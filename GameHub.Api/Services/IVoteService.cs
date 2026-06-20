namespace GameHub.Services;

/// <summary>
/// Generic voting engine, shared by posts and comments. Every method takes
/// both postId and commentId so one target type's caller passes null for
/// the other — exactly one of the two must be supplied.
/// </summary>
public interface IVoteService
{
    /// <summary>
    /// Sets a user's vote on a post or comment:
    /// no existing vote → creates one; existing vote with the SAME
    /// voteType → deletes it (toggle off); existing vote with a DIFFERENT
    /// voteType → updates it.
    /// </summary>
    Task SetVoteAsync(int userId, int? postId, int? commentId, int voteType);

    /// <summary>Sum of VoteType across all votes for the given post or comment.</summary>
    Task<int> GetScoreAsync(int? postId, int? commentId);

    /// <summary>The given user's vote on the post/comment: 1, -1, or null if they haven't voted.</summary>
    Task<int?> GetUserVoteAsync(int userId, int? postId, int? commentId);
}
