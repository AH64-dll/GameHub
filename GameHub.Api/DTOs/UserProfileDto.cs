namespace GameHub.DTOs;

public class UserProfileDto
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string? ProfilePictureUrl { get; set; }
    public string? Bio { get; set; }

    /// <summary>When the user created their account.</summary>
    public DateTime CreatedAt { get; set; }

    /// <summary>Total number of posts the user has made.</summary>
    public int PostCount { get; set; }

    /// <summary>All games the user has favorited, newest-first.</summary>
    public List<GameDto> FavoriteGames { get; set; } = new();

    /// <summary>The user's 10 most recent posts.</summary>
    public List<PostDto> RecentPosts { get; set; } = new();
}
