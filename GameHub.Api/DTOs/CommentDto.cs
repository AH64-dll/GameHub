namespace GameHub.DTOs;

public class CommentDto
{
    public int Id { get; set; }
    public int PostId { get; set; }
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public int? ParentCommentId { get; set; }
    public string Content { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public int Score { get; set; }

    /// <summary>The caller's own vote on this comment: 1, -1, or null if unauthenticated/hasn't voted.</summary>
    public int? UserVote { get; set; }

    /// <summary>Direct children of this comment, sorted by CreatedAt ascending (oldest first).</summary>
    public List<CommentDto> Replies { get; set; } = new();
}
