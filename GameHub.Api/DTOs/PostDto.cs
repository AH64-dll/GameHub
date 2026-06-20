namespace GameHub.DTOs;

public class PostDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ContentPreview { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public int? GameId { get; set; }
    public string? GameTitle { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public int Score { get; set; }
    public int CommentCount { get; set; }

    /// <summary>The current caller's own vote on this post: 1, -1, or null if unauthenticated/hasn't voted.</summary>
    public int? UserVote { get; set; }
}
