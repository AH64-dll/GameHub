using GameHub.Data;
using GameHub.DTOs;
using GameHub.Models;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class ProfileService : IProfileService
{
    private readonly ApplicationDbContext _context;

    public ProfileService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  GetProfileByUsernameAsync                                           //
    // ------------------------------------------------------------------ //

    public async Task<UserProfileDto?> GetProfileByUsernameAsync(string username)
    {
        // Username lookup is case-insensitive — same approach as AuthService
        // uniqueness checks (ToLower on both sides, relies on no collation
        // surprises at the DB level).
        var user = await _context.Users
            .FirstOrDefaultAsync(u => u.Username.ToLower() == username.ToLower());

        if (user is null)
            return null;

        return await BuildProfileDtoAsync(user);
    }

    // ------------------------------------------------------------------ //
    //  UpdateProfileAsync                                                  //
    // ------------------------------------------------------------------ //

    public async Task<UserProfileDto> UpdateProfileAsync(int userId, UpdateProfileDto dto)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
        if (user is null)
            throw new KeyNotFoundException($"User with ID {userId} was not found.");

        // Full PUT replacement: null in the DTO intentionally clears the
        // field. This matches how UpdatePostDto replaces Title and Content
        // in PostService — the frontend sends the complete new state.
        user.Bio               = dto.Bio;
        user.ProfilePictureUrl = dto.ProfilePictureUrl;

        await _context.SaveChangesAsync();

        // Re-use BuildProfileDtoAsync so the response shape is always
        // assembled in exactly one place, mirroring how PostService
        // delegates to GetPostByIdAsync after create/update.
        return await BuildProfileDtoAsync(user);
    }

    // ------------------------------------------------------------------ //
    //  UpdateThemeAsync                                                    //
    // ------------------------------------------------------------------ //

    public async Task<bool> UpdateThemeAsync(int userId, string theme)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);

        if (user is null)
            return false;   // Shouldn't happen with a valid JWT, but guards defensively.

        user.ThemePreference = theme;
        await _context.SaveChangesAsync();

        return true;
    }

    // ------------------------------------------------------------------ //
    //  Private helper — shared by Get and Update                          //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Builds the full UserProfileDto from an already-fetched User entity.
    /// Makes three focused round-trips instead of one giant join so each
    /// query stays simple and the EF translation stays predictable:
    ///   1. PostCount   — COUNT, no columns needed
    ///   2. FavoriteGames — ordered by AddedAt, mirrors FavoriteService
    ///   3. RecentPosts   — top-10 by CreatedAt desc, mirrors PostService
    /// </summary>
    private async Task<UserProfileDto> BuildProfileDtoAsync(User user)
    {
        // ── Round-trip 1: post count ──────────────────────────────────── //
        var postCount = await _context.Posts
            .CountAsync(p => p.UserId == user.Id);

        // ── Round-trip 2: favorited games (newest-first) ─────────────── //
        // Mirrors FavoriteService.GetFavoritesAsync exactly so the shape
        // of each GameDto is consistent across the API.
        var favoriteGames = await _context.Favorites
            .Where(f => f.UserId == user.Id)
            .OrderByDescending(f => f.AddedAt)
            .Select(f => new GameDto
            {
                Id            = f.Game.Id,
                Title         = f.Game.Title,
                Description   = f.Game.Description,
                CoverImageUrl = f.Game.CoverImageUrl,
                ReleaseDate   = f.Game.ReleaseDate,
                Developer     = f.Game.Developer,
                Publisher     = f.Game.Publisher,
                Platform      = f.Game.Platform,
                AverageRating = f.Game.AverageRating,
                Genres        = f.Game.GameGenres.Select(gg => gg.Genre.Name).ToList()
            })
            .ToListAsync();

        // ── Round-trip 3: 10 most recent posts ───────────────────────── //
        // Mirrors PostService.GetPostsAsync projection.
        // UserVote is always null here — the profile is a public endpoint
        // and we don't know the viewer's identity at the service layer.
        // Score and CommentCount use the same correlated sub-queries as
        // PostService so behaviour is identical across the API.
        var recentPosts = await _context.Posts
            .Where(p => p.UserId == user.Id)
            .OrderByDescending(p => p.CreatedAt)
            .Take(10)
            .Select(p => new PostDto
            {
                Id             = p.Id,
                Title          = p.Title,
                ContentPreview = p.Content.Length > 150
                                    ? p.Content.Substring(0, 150) + "..."
                                    : p.Content,
                Username       = p.User.Username,
                GameId         = p.GameId,
                GameTitle      = _context.Games
                                    .Where(g => g.Id == p.GameId)
                                    .Select(g => g.Title)
                                    .FirstOrDefault(),
                CreatedAt      = p.CreatedAt,
                UpdatedAt      = p.UpdatedAt,
                Score          = _context.Votes
                                    .Where(v => v.PostId == p.Id)
                                    .Sum(v => v.VoteType),
                CommentCount   = _context.Comments
                                    .Count(c => c.PostId == p.Id),
                UserVote       = null
            })
            .ToListAsync();

        return new UserProfileDto
        {
            Id                = user.Id,
            Username          = user.Username,
            ProfilePictureUrl = user.ProfilePictureUrl,
            Bio               = user.Bio,
            CreatedAt         = user.CreatedAt,
            PostCount         = postCount,
            FavoriteGames     = favoriteGames,
            RecentPosts       = recentPosts
        };
    }
}
