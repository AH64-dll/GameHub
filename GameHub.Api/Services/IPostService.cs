using GameHub.DTOs;

namespace GameHub.Services;

/// <summary>
/// Result of an update attempt. A bare nullable PostDetailsDto can't tell
/// the controller whether to return 404 (post doesn't exist) or 403 (post
/// exists but belongs to someone else) — Post is null in both failure
/// cases, and Forbidden distinguishes which one happened.
/// </summary>
public record PostUpdateResult(PostDetailsDto? Post, bool Forbidden);

public interface IPostService
{
    /// <summary>
    /// Paginated post feed. <paramref name="sort"/> is "new" (CreatedAt
    /// desc) or "top" (Score desc); anything else falls back to "new".
    /// <paramref name="currentUserId"/> is null for unauthenticated
    /// callers, in which case every item's UserVote is null.
    /// </summary>
    Task<PagedResult<PostDto>> GetPostsAsync(int? currentUserId, string sort, int? gameId, int page, int pageSize);

    /// <summary>Full post detail, or null if it doesn't exist.</summary>
    Task<PostDetailsDto?> GetPostByIdAsync(int id, int? currentUserId);

    /// <summary>Cheap existence check — used by the vote endpoint to 404 without the full detail projection.</summary>
    Task<bool> PostExistsAsync(int id);

    Task<PostDetailsDto> CreatePostAsync(int userId, CreatePostDto dto);

    /// <summary>Only the post's owner may update it — see <see cref="PostUpdateResult"/>.</summary>
    Task<PostUpdateResult> UpdatePostAsync(int postId, int userId, UpdatePostDto dto);

    /// <summary>
    /// Only the post's owner may delete it. Returns false both when the
    /// post doesn't exist and when it exists but belongs to someone else
    /// (the controller maps either case to 404 — same tradeoff as
    /// RemoveFavoriteAsync in Phase 4).
    /// </summary>
    Task<bool> DeletePostAsync(int postId, int userId);
}
