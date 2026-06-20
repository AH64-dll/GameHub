namespace GameHub.Models;

public class Vote
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int? PostId { get; set; }
    public Post? Post { get; set; }

    public int? CommentId { get; set; }
    public Comment? Comment { get; set; }

    public int VoteType { get; set; }

    public DateTime CreatedAt { get; set; }
}
