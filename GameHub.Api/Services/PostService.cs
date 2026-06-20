using GameHub.Data;
using GameHub.DTOs;
using GameHub.Models;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class PostService : IPostService
{
    private readonly ApplicationDbContext _context;

    public PostService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  GetPostsAsync — paginated feed, sorted "new" or "top"               //
    // ------------------------------------------------------------------ //

    public async Task<PagedResult<PostDto>> GetPostsAsync(
        int? currentUserId, string sort, int? gameId, int page, int pageSize)
    {
        var query = _context.Posts.AsQueryable();

        if (gameId.HasValue)
            query = query.Where(p => p.GameId == gameId.Value);

        var totalCount = await query.CountAsync();

        query = string.Equals(sort, "top", StringComparison.OrdinalIgnoreCase)
            ? query.OrderByDescending(p => _context.Votes.Where(v => v.PostId == p.Id).Sum(v => v.VoteType))
            : query.OrderByDescending(p => p.CreatedAt);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PostDto
            {
                Id             = p.Id,
                Title          = p.Title,
                ContentPreview = p.Content.Length > 150
                                    ? p.Content.Substring(0, 150) + "..."
                                    : p.Content,
                Username       = p.User.Username,
                GameId         = p.GameId,
                // Queried directly off Games (not via a Post.Game nav
                // property) since GameId == null naturally yields no match
                // and FirstOrDefault() returns null either way — works
                // whether or not Post.cs declares that navigation.
                GameTitle      = _context.Games.Where(g => g.Id == p.GameId).Select(g => g.Title).FirstOrDefault(),
                CreatedAt      = p.CreatedAt,
                UpdatedAt      = p.UpdatedAt,
                Score          = _context.Votes.Where(v => v.PostId == p.Id).Sum(v => v.VoteType),
                CommentCount   = _context.Comments.Count(c => c.PostId == p.Id),
                // Same trick for the anonymous case: comparing to a null
                // currentUserId naturally matches no rows.
                UserVote       = _context.Votes
                                    .Where(v => v.PostId == p.Id && v.UserId == currentUserId)
                                    .Select(v => (int?)v.VoteType)
                                    .FirstOrDefault()
            })
            .ToListAsync();

        return new PagedResult<PostDto>
        {
            Items      = items,
            TotalCount = totalCount,
            Page       = page,
            PageSize   = pageSize
        };
    }

    // ------------------------------------------------------------------ //
    //  GetPostByIdAsync                                                    //
    // ------------------------------------------------------------------ //

    public async Task<PostDetailsDto?> GetPostByIdAsync(int id, int? currentUserId) =>
        await _context.Posts
            .Where(p => p.Id == id)
            .Select(p => new PostDetailsDto
            {
                Id           = p.Id,
                Title        = p.Title,
                Content      = p.Content,
                Username     = p.User.Username,
                GameId       = p.GameId,
                GameTitle    = _context.Games.Where(g => g.Id == p.GameId).Select(g => g.Title).FirstOrDefault(),
                CreatedAt    = p.CreatedAt,
                UpdatedAt    = p.UpdatedAt,
                Score        = _context.Votes.Where(v => v.PostId == p.Id).Sum(v => v.VoteType),
                CommentCount = _context.Comments.Count(c => c.PostId == p.Id),
                UserVote     = _context.Votes
                                    .Where(v => v.PostId == p.Id && v.UserId == currentUserId)
                                    .Select(v => (int?)v.VoteType)
                                    .FirstOrDefault()
            })
            .FirstOrDefaultAsync();

    // ------------------------------------------------------------------ //
    //  PostExistsAsync                                                     //
    // ------------------------------------------------------------------ //

    public async Task<bool> PostExistsAsync(int id) =>
        await _context.Posts.AnyAsync(p => p.Id == id);

    // ------------------------------------------------------------------ //
    //  CreatePostAsync                                                     //
    // ------------------------------------------------------------------ //

    public async Task<PostDetailsDto> CreatePostAsync(int userId, CreatePostDto dto)
    {
        var post = new Post
        {
            UserId    = userId,
            GameId    = dto.GameId,
            Title     = dto.Title,
            Content   = dto.Content,
            CreatedAt = DateTime.UtcNow
        };

        _context.Posts.Add(post);
        await _context.SaveChangesAsync();

        // Re-fetch through GetPostByIdAsync so the response is built
        // exactly the same way every other endpoint builds one (Username,
        // GameTitle, Score = 0, CommentCount = 0, UserVote = null).
        var created = await GetPostByIdAsync(post.Id, userId);
        return created ?? throw new InvalidOperationException("Failed to retrieve created post.");
    }

    // ------------------------------------------------------------------ //
    //  UpdatePostAsync                                                     //
    // ------------------------------------------------------------------ //

    public async Task<PostUpdateResult> UpdatePostAsync(int postId, int userId, UpdatePostDto dto)
    {
        var post = await _context.Posts.FirstOrDefaultAsync(p => p.Id == postId);

        if (post is null)
            return new PostUpdateResult(null, Forbidden: false);

        if (post.UserId != userId)
            return new PostUpdateResult(null, Forbidden: true);

        post.Title     = dto.Title;
        post.Content   = dto.Content;
        post.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return new PostUpdateResult(await GetPostByIdAsync(postId, userId), Forbidden: false);
    }

    // ------------------------------------------------------------------ //
    //  DeletePostAsync                                                     //
    // ------------------------------------------------------------------ //

    public async Task<bool> DeletePostAsync(int postId, int userId)
    {
        var post = await _context.Posts
            .FirstOrDefaultAsync(p => p.Id == postId && p.UserId == userId);

        if (post is null)
            return false;

        _context.Posts.Remove(post);
        await _context.SaveChangesAsync();
        return true;
    }
}
