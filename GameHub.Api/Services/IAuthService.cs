using GameHub.DTOs;

namespace GameHub.Services;

/// <summary>
/// Wraps every auth operation result so controllers can branch on
/// success/failure without catching exceptions for flow control.
/// </summary>
/// <param name="Success">Whether the operation succeeded.</param>
/// <param name="Data">Populated on success; null on failure.</param>
/// <param name="Error">Human-readable error message on failure.</param>
/// <param name="StatusCode">Suggested HTTP status code (201, 200, 401, 409…).</param>
public record AuthResult(bool Success, AuthResponseDto? Data, string? Error, int StatusCode);

public interface IAuthService
{
    /// <summary>
    /// Registers a new user. Returns 409 if username or email is already taken.
    /// </summary>
    Task<AuthResult> RegisterAsync(RegisterDto dto);

    /// <summary>
    /// Authenticates an existing user. Returns 401 on invalid credentials.
    /// </summary>
    Task<AuthResult> LoginAsync(LoginDto dto);
}
