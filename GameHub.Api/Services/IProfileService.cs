using GameHub.DTOs;

namespace GameHub.Services;

public interface IProfileService
{
    /// <summary>
    /// Returns the public profile for the given username, or null when
    /// the user doesn't exist (controller maps null → 404). Username
    /// lookup is case-insensitive to match registration behaviour.
    /// </summary>
    Task<UserProfileDto?> GetProfileByUsernameAsync(string username);

    /// <summary>
    /// Overwrites the caller's Bio and ProfilePictureUrl with the values
    /// in the DTO. Null values clear the field (full PUT replacement of
    /// the two editable columns). The caller's id comes from the JWT —
    /// the controller never reads an id from the request body.
    /// Returns the updated profile so the frontend can reflect the change
    /// immediately without a second GET.
    /// </summary>
    Task<UserProfileDto> UpdateProfileAsync(int userId, UpdateProfileDto dto);

    /// <summary>
    /// Persists a new theme preference for the caller.
    /// The controller validates that the value is one of the three
    /// permitted strings before calling this method, so no re-validation
    /// is needed here. Returns false only if the user row is somehow
    /// missing (should never happen with a valid JWT).
    /// </summary>
    Task<bool> UpdateThemeAsync(int userId, string theme);
}
