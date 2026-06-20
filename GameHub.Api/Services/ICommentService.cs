using GameHub.DTOs;

namespace GameHub.Services;

/// <summary>
/// Returned by AddCommentAsync. A bare nullable CommentDto can't tell the
/// controller whether to 404 (post not found) or 400 (invalid parent), so
/// the two failure flags distinguish which validation failed.
/// </summary>
public record CommentAddResult(CommentDto? Comment, bool PostNotFound, bool InvalidParent);

/// <summary>
/// Returned by DeleteCommentAsync. A simple bool can't distinguish
/// 404 (comment not found) from 403 (found but caller isn't the owner),
/// so Forbidden carries that distinction — mirroring PostUpdateResult's
/// pattern from Phase 5.
/// </summary>
public record CommentDeleteResult(bool Success, bool Forbidden);

public interface ICommentService
{
    /// <summary>
    /// Fetches all comments for a post in exactly two database round-trips
    /// (comments + their aggregate votes), then builds the nested tree in
    /// memory. Top-level comments are sorted by Score descending; replies
    /// within every level by CreatedAt ascending (oldest first).
    /// </summary>
    Task<List<CommentDto>> GetCommentTreeAsync(int postId, int? currentUserId);

    /// <summary>
    /// Creates a new comment. Returns PostNotFound=true if the post doesn't
    /// exist, or InvalidParent=true if ParentCommentId is set but the parent
    /// doesn't exist or belongs to a different post.
    /// </summary>
    Task<CommentAddResult> AddCommentAsync(int userId, CreateCommentDto dto);

    /// <summary>
    /// Soft-deletes a comment by replacing its Content with "[deleted]".
    /// The row is kept so replies don't orphan or break the tree.
    /// Returns Forbidden=true if the comment exists but the caller is not
    /// its owner; returns Success=false, Forbidden=false when not found.
    /// </summary>
    Task<CommentDeleteResult> DeleteCommentAsync(int commentId, int userId);

    /// <summary>
    /// Cheap existence check used by the vote endpoint to return 404
    /// without loading the full comment entity.
    /// </summary>
    Task<bool> CommentExistsAsync(int commentId);
}
