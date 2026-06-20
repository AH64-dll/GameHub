using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GameHub.Data;
using GameHub.DTOs;
using GameHub.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace GameHub.Services;

public class AuthService : IAuthService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    public AuthService(ApplicationDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    // ------------------------------------------------------------------ //
    //  Register                                                            //
    // ------------------------------------------------------------------ //

    public async Task<AuthResult> RegisterAsync(RegisterDto dto)
    {
        bool usernameTaken = await _context.Users
            .AnyAsync(u => u.Username != null && u.Username.ToLower() == dto.Username.ToLower());

        if (usernameTaken)
            return new AuthResult(false, null, "Username is already taken.", 409);

        bool emailTaken = await _context.Users
            .AnyAsync(u => u.Email != null && u.Email.ToLower() == dto.Email.ToLower());

        if (emailTaken)
            return new AuthResult(false, null, "Email is already registered.", 409);

        // --- create user ---------------------------------------------- //
        var user = new User
        {
            Username        = dto.Username,
            Email           = dto.Email.ToLower(),
            PasswordHash    = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            ThemePreference = "dark",
            CreatedAt       = DateTime.UtcNow
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        var token = GenerateJwtToken(user);

        return new AuthResult(true, MapToResponse(user, token), null, 201);
    }

    // ------------------------------------------------------------------ //
    //  Login                                                               //
    // ------------------------------------------------------------------ //

    public async Task<AuthResult> LoginAsync(LoginDto dto)
    {
        // Accept both email and username, case-insensitive.
        var lower = dto.Email.ToLower();
        var user = await _context.Users
            .FirstOrDefaultAsync(u =>
                (u.Email != null && u.Email.ToLower() == lower) ||
                (u.Username != null && u.Username.ToLower() == lower));

        // Deliberate: same message for "not found" and "wrong password"
        // to avoid leaking whether an account exists.
        if (user is null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            return new AuthResult(false, null, "Invalid email or password.", 401);

        var token = GenerateJwtToken(user);

        return new AuthResult(true, MapToResponse(user, token), null, 200);
    }

    // ------------------------------------------------------------------ //
    //  JWT generation                                                      //
    // ------------------------------------------------------------------ //

    private string GenerateJwtToken(User user)
    {
        var rawKey = _configuration["Jwt:Key"]
            ?? throw new InvalidOperationException("Jwt:Key is missing from configuration.");

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(rawKey));
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name,           user.Username),
            new Claim(ClaimTypes.Email,          user.Email)
        };

        var expiryMinutes = int.TryParse(_configuration["Jwt:ExpiryMinutes"], out var m) ? m : 60;

        var tokenDescriptor = new JwtSecurityToken(
            issuer:            _configuration["Jwt:Issuer"],
            audience:          _configuration["Jwt:Audience"],
            claims:            claims,
            expires:           DateTime.UtcNow.AddMinutes(expiryMinutes),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
    }

    // ------------------------------------------------------------------ //
    //  Private helpers                                                     //
    // ------------------------------------------------------------------ //

    private static AuthResponseDto MapToResponse(User user, string token) =>
        new AuthResponseDto
        {
            Token    = token,
            UserId   = user.Id,
            Username = user.Username,
            Email    = user.Email
        };
}
