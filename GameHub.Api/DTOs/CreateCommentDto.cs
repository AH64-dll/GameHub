using System.ComponentModel.DataAnnotations;

namespace GameHub.DTOs;

public class CreateCommentDto
{
    /// <summary>The post this comment belongs to.</summary>
    [Required]
    public int PostId { get; set; }

    /// <summary>
    /// ID of the comment being replied to. Null means this is a top-level
    /// comment on the post. When set, the parent must exist AND belong to
    /// the same PostId — CommentService validates this and returns 400 if not.
    /// </summary>
    public int? ParentCommentId { get; set; }

    [Required]
    [StringLength(10000, MinimumLength = 1, ErrorMessage = "Content must be between 1 and 10,000 characters.")]
    public string Content { get; set; } = string.Empty;
}
