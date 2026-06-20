using GameHub.Data;
using GameHub.DTOs;
using GameHub.Models;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class CommentService : ICommentService
{
    private readonly ApplicationDbContext _context;

    public CommentService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  GetCommentTreeAsync                                                 //
    // ------------------------------------------------------------------ //

    public async Task<List<CommentDto>> GetCommentTreeAsync(int postId, int? currentUserId)
    {
        // ── Round-trip 1: all comments for this post, with author names ── //
        var comments = await _context.Comments
            .Where(c => c.PostId == postId)
            .Include(c => c.User)
            .ToListAsync();

        if (comments.Count == 0)
            return new List<CommentDto>();

        // ── Round-trip 2: all votes for those comments — no N+1 ────────── //
        var commentIds = comments.Select(c => c.Id).ToList();

        var allVotes = await _context.Votes
            .Where(v => v.CommentId.HasValue && commentIds.Contains(v.CommentId.Value))
            .ToListAsync();

        // Build per-comment score and per-user vote lookups entirely in memory.
        var scoresByCommentId = allVotes
            .GroupBy(v => v.CommentId!.Value)
            .ToDictionary(g => g.Key, g => g.Sum(v => v.VoteType));

        // When currentUserId is null the dictionary stays empty so every
        // GetValueOrDefault call below returns null — UserVote stays null
        // for unauthenticated callers, matching the Post feed behaviour.
        var userVoteByCommentId = currentUserId.HasValue
            ? allVotes
                .Where(v => v.UserId == currentUserId.Value)
                .ToDictionary(v => v.CommentId!.Value, v => (int?)v.VoteType)
            : new Dictionary<int, int?>();

        // ── Project flat list to DTOs ────────────────────────────────────── //
        var dtoById = comments.ToDictionary(c => c.Id, c => new CommentDto
        {
            Id              = c.Id,
            PostId          = c.PostId,
            UserId          = c.UserId,
            Username        = c.User.Username,
            ParentCommentId = c.ParentCommentId,
            Content         = c.Content,
            CreatedAt       = c.CreatedAt,
            Score           = scoresByCommentId.GetValueOrDefault(c.Id, 0),
            UserVote        = userVoteByCommentId.GetValueOrDefault(c.Id),
            Replies         = new List<CommentDto>()
        });

        // ── Assemble the tree in memory ──────────────────────────────────── //
        var roots = new List<CommentDto>();

        foreach (var dto in dtoById.Values)
        {
            if (dto.ParentCommentId is null)
            {
                roots.Add(dto);
            }
            else if (dtoById.TryGetValue(dto.ParentCommentId.Value, out var parent))
            {
                parent.Replies.Add(dto);
            }
            // Orphaned replies (parent row belongs to a different post) fall
            // through silently — AddCommentAsync validation prevents this in
            // practice, but the tree builder shouldn't throw if it happens.
        }

        // ── Sort ─────────────────────────────────────────────────────────── //
        // Top-level comments: highest score first.
        roots.Sort((a, b) => b.Score.CompareTo(a.Score));

        // Replies at every depth level: oldest first.
        SortRepliesRecursively(roots);

        return roots;
    }

    // ------------------------------------------------------------------ //
    //  AddCommentAsync                                                     //
    // ------------------------------------------------------------------ //

    public async Task<CommentAddResult> AddCommentAsync(int userId, CreateCommentDto dto)
    {
        // Validate the target post exists.
        if (!await _context.Posts.AnyAsync(p => p.Id == dto.PostId))
            return new CommentAddResult(null, PostNotFound: true, InvalidParent: false);

        // Validate the parent comment when this is a reply:
        //   • parent must exist
        //   • parent must belong to the same post (prevents cross-post threading)
        if (dto.ParentCommentId.HasValue)
        {
            var parent = await _context.Comments
                .FirstOrDefaultAsync(c => c.Id == dto.ParentCommentId.Value);

            if (parent is null || parent.PostId != dto.PostId)
                return new CommentAddResult(null, PostNotFound: false, InvalidParent: true);
        }

        var comment = new Comment
        {
            UserId          = userId,
            PostId          = dto.PostId,
            ParentCommentId = dto.ParentCommentId,
            Content         = dto.Content,
            CreatedAt       = DateTime.UtcNow
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        // Re-fetch with User so Username is populated without rebuilding
        // the entire post comment tree.
        var created = await _context.Comments
            .Include(c => c.User)
            .FirstAsync(c => c.Id == comment.Id);

        return new CommentAddResult(new CommentDto
        {
            Id              = created.Id,
            PostId          = created.PostId,
            UserId          = created.UserId,
            Username        = created.User.Username,
            ParentCommentId = created.ParentCommentId,
            Content         = created.Content,
            CreatedAt       = created.CreatedAt,
            Score           = 0,       // brand-new comment has no votes yet
            UserVote        = null,
            Replies         = new List<CommentDto>()
        }, PostNotFound: false, InvalidParent: false);
    }

    // ------------------------------------------------------------------ //
    //  DeleteCommentAsync                                                  //
    // ------------------------------------------------------------------ //

    public async Task<CommentDeleteResult> DeleteCommentAsync(int commentId, int userId)
    {
        var comment = await _context.Comments
            .FirstOrDefaultAsync(c => c.Id == commentId);

        if (comment is null)
            return new CommentDeleteResult(Success: false, Forbidden: false);   // → 404

        if (comment.UserId != userId)
            return new CommentDeleteResult(Success: false, Forbidden: true);    // → 403

        // Soft delete: tombstone the content, leave the row so replies keep
        // their ParentCommentId and the thread structure stays intact.
        // Votes on a soft-deleted comment are intentionally preserved —
        // they'll never surface again (the row looks deleted to readers)
        // but removing them would require additional queries and a cascade
        // that fights the DB's NoAction soft-delete design.
        comment.Content = "[deleted]";
        await _context.SaveChangesAsync();

        return new CommentDeleteResult(Success: true, Forbidden: false);        // → 204
    }

    // ------------------------------------------------------------------ //
    //  CommentExistsAsync                                                  //
    // ------------------------------------------------------------------ //

    public async Task<bool> CommentExistsAsync(int commentId) =>
        await _context.Comments.AnyAsync(c => c.Id == commentId);

    // ------------------------------------------------------------------ //
    //  Private helpers                                                     //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Recursively sorts every Replies list by CreatedAt ascending.
    /// Called after the root list has already been sorted by Score so we
    /// don't accidentally re-sort the root level here.
    /// </summary>
    private static void SortRepliesRecursively(List<CommentDto> comments)
    {
        foreach (var comment in comments)
        {
            comment.Replies.Sort((a, b) => a.CreatedAt.CompareTo(b.CreatedAt));
            SortRepliesRecursively(comment.Replies);
        }
    }
}
