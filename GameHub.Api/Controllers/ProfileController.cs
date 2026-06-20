using System.Security.Claims;
using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

[ApiController]
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    private readonly IProfileService _profileService;

    public ProfileController(IProfileService profileService)
    {
        _profileService = profileService;
    }

    private int CurrentUserId
    {
        get
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (claim is null || !int.TryParse(claim, out var id))
                throw new UnauthorizedAccessException("Invalid or missing user identifier in token.");
            return id;
        }
    }

    // ------------------------------------------------------------------ //
    //  GET /api/profile/{username}                                         //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Returns the public profile for any registered user.
    /// No authentication required; UserVote inside RecentPosts is always
    /// null since the viewer's identity is not used.
    /// </summary>
    /// <response code="200">User profile with post count, favorites, and recent posts.</response>
    /// <response code="404">No user with that username exists.</response>
    [HttpGet("{username}")]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProfile(string username)
    {
        var profile = await _profileService.GetProfileByUsernameAsync(username);

        if (profile is null)
            return NotFound(new { message = $"User '{username}' was not found." });

        return Ok(profile);
    }

    // ------------------------------------------------------------------ //
    //  PUT /api/profile                                                    //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Updates the authenticated user's Bio and ProfilePictureUrl.
    /// The caller's identity comes exclusively from the JWT — any user id
    /// in the request body (if the client mistakenly sends one) is ignored.
    /// Null values clear the corresponding field (full PUT replacement).
    /// </summary>
    /// <response code="200">Updated profile.</response>
    /// <response code="400">Validation errors (e.g. Bio exceeds 500 characters).</response>
    [HttpPut]
    [Authorize]
    [ProducesResponseType(typeof(UserProfileDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        var profile = await _profileService.UpdateProfileAsync(CurrentUserId, dto);
        return Ok(profile);
    }

    // ------------------------------------------------------------------ //
    //  PUT /api/profile/theme                                              //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Updates the authenticated user's theme preference.
    /// Only "dark", "pink", and "red" are accepted; anything else returns
    /// 400 — the same guard pattern used for VoteType in the vote endpoints.
    /// </summary>
    /// <response code="204">Theme updated.</response>
    /// <response code="400">ThemePreference must be "dark", "pink", or "red".</response>
    [HttpPut("theme")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UpdateTheme([FromBody] UpdateThemeDto dto)
    {
        // Allowlist check — DataAnnotations can't express "one of these
        // three specific strings", so we validate explicitly and return 400,
        // mirroring VoteDto's "must be 1 or -1" pattern in the vote endpoints.
        var allowed = new[] { "dark", "pink", "red" };
        if (!allowed.Contains(dto.ThemePreference, StringComparer.Ordinal))
            return BadRequest(new { message = "ThemePreference must be \"dark\", \"pink\", or \"red\"." });

        await _profileService.UpdateThemeAsync(CurrentUserId, dto.ThemePreference);
        return NoContent();
    }
}
