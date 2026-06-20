using System.ComponentModel.DataAnnotations;

namespace GameHub.DTOs;

public class CreatePostDto
{
    [Required]
    [StringLength(300, MinimumLength = 3, ErrorMessage = "Title must be between 3 and 300 characters.")]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(10000, MinimumLength = 1, ErrorMessage = "Content must be between 1 and 10000 characters.")]
    public string Content { get; set; } = string.Empty;

    /// <summary>Optional game this post is about. Null for general discussion posts.</summary>
    public int? GameId { get; set; }
}
