using System.ComponentModel.DataAnnotations;

namespace GameHub.DTOs;

public class UpdateThemeDto
{
    /// <summary>
    /// Must be exactly "dark", "pink", or "red". DataAnnotations cannot
    /// express an enum-like allowlist for strings, so the controller
    /// validates this explicitly and returns 400 for anything else —
    /// the same pattern used for VoteType in VoteDto.
    /// </summary>
    [Required]
    public string ThemePreference { get; set; } = string.Empty;
}
