using System.ComponentModel.DataAnnotations;

namespace GameHub.Models;

public class User
{
    public int Id { get; set; }

    [Required]
    [MaxLength(50)]
    public string Username { get; set; } = string.Empty;

    [Required]
    [MaxLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string PasswordHash { get; set; } = string.Empty;

    public string? ProfilePictureUrl { get; set; }

    [MaxLength(500)]
    public string? Bio { get; set; }

    public string ThemePreference { get; set; } = "dark";

    public DateTime CreatedAt { get; set; }

    public ICollection<Favorite> Favorites { get; set; } = new List<Favorite>();
}
