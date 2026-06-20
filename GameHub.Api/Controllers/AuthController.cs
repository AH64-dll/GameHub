using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    // ------------------------------------------------------------------ //
    //  POST /api/auth/register                                             //
    // ------------------------------------------------------------------ //

    /// <summary>Creates a new account and returns a JWT on success.</summary>
    /// <response code="201">Account created; JWT included in body.</response>
    /// <response code="400">Validation errors (missing/invalid fields).</response>
    /// <response code="409">Username or email is already taken.</response>
    [HttpPost("register")]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register([FromBody] RegisterDto dto)
    {
        var result = await _authService.RegisterAsync(dto);

        if (!result.Success)
            return Conflict(new { message = result.Error });

        return StatusCode(StatusCodes.Status201Created, result.Data);
    }

    // ------------------------------------------------------------------ //
    //  POST /api/auth/login                                                //
    // ------------------------------------------------------------------ //

    /// <summary>Authenticates an existing account and returns a JWT on success.</summary>
    /// <response code="200">Login successful; JWT included in body.</response>
    /// <response code="400">Validation errors.</response>
    /// <response code="401">Invalid email or password.</response>
    [HttpPost("login")]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var result = await _authService.LoginAsync(dto);

        if (!result.Success)
            return Unauthorized(new { message = result.Error });

        return Ok(result.Data);
    }
}
