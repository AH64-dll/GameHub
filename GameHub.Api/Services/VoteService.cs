using GameHub.Data;
using GameHub.Models;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class VoteService : IVoteService
{
    private readonly ApplicationDbContext _context;

    public VoteService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  SetVoteAsync                                                        //
    // ------------------------------------------------------------------ //

    public async Task SetVoteAsync(int userId, int? postId, int? commentId, int voteType)
    {
        ValidateTarget(postId, commentId);

        var existing = await _context.Votes.FirstOrDefaultAsync(v =>
            v.UserId == userId && v.PostId == postId && v.CommentId == commentId);

        if (existing is null)
        {
            _context.Votes.Add(new Vote
            {
                UserId    = userId,
                PostId    = postId,
                CommentId = commentId,
                VoteType  = voteType,
                CreatedAt = DateTime.UtcNow
            });
        }
        else if (existing.VoteType == voteType)
        {
            // Clicking the same direction again un-votes (toggle off).
            _context.Votes.Remove(existing);
        }
        else
        {
            // Switching direction (e.g. downvote -> upvote). CreatedAt is
            // left as the original vote time rather than bumped — it marks
            // when the user first engaged with this post/comment, not when
            // they last flipped their mind.
            existing.VoteType = voteType;
        }

        await _context.SaveChangesAsync();
    }

    // ------------------------------------------------------------------ //
    //  GetScoreAsync                                                       //
    // ------------------------------------------------------------------ //

    public async Task<int> GetScoreAsync(int? postId, int? commentId)
    {
        ValidateTarget(postId, commentId);

        return await _context.Votes
            .Where(v => v.PostId == postId && v.CommentId == commentId)
            .SumAsync(v => v.VoteType);
    }

    // ------------------------------------------------------------------ //
    //  GetUserVoteAsync                                                    //
    // ------------------------------------------------------------------ //

    public async Task<int?> GetUserVoteAsync(int userId, int? postId, int? commentId)
    {
        ValidateTarget(postId, commentId);

        var vote = await _context.Votes.FirstOrDefaultAsync(v =>
            v.UserId == userId && v.PostId == postId && v.CommentId == commentId);

        return vote?.VoteType;
    }

    // ------------------------------------------------------------------ //
    //  Every public method above requires exactly one of postId/commentId  //
    //  — this guards against the ambiguous "both" or "neither" case for    //
    //  callers in both Phase 5 (posts) and Phase 6 (comments).             //
    // ------------------------------------------------------------------ //

    private static void ValidateTarget(int? postId, int? commentId)
    {
        if (postId.HasValue == commentId.HasValue)
            throw new ArgumentException("Exactly one of postId or commentId must be specified.");
    }
}
