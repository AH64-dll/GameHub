using System.ComponentModel.DataAnnotations;

namespace GameHub.DTOs;

public class UpdateProfileDto
{
    /// <summary>
    /// Null clears the bio (PUT semantics — full replacement of the
    /// editable fields). Enforced max-length only when a value is provided.
    /// </summary>
    [StringLength(500, ErrorMessage = "Bio must be at most 500 characters.")]
    public string? Bio { get; set; }

    /// <summary>
    /// Absolute URL to a profile picture. Null clears the existing value.
    /// No server-side URL validation — the frontend is responsible for
    /// uploading the image and passing back the resulting URL.
    /// </summary>
    public string? ProfilePictureUrl { get; set; }
}
