// Services/GameService.cs
using GameHub.Data;
using GameHub.DTOs;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class GameService : IGameService
{
    private readonly ApplicationDbContext _context;

    public GameService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  GetGamesAsync — paginated list with optional search + genre filter  //
    // ------------------------------------------------------------------ //

    public async Task<PagedResult<GameDto>> GetGamesAsync(
        string? search,
        int? genreId,
        int page,
        int pageSize)
    {
        var query = _context.Games.AsQueryable();

        // Title search — case-insensitivity relies on the DB collation
        // (SQL Server default is CI/AI; fine for most setups).
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(g => g.Title.Contains(search));

        // Genre filter — game must have at least one GameGenre with the given id
        if (genreId.HasValue)
            query = query.Where(g => g.GameGenres.Any(gg => gg.GenreId == genreId.Value));

        // Count before pagination so the UI can compute total pages
        var totalCount = await query.CountAsync();

        // Project directly to DTO — avoids loading full entity graph
        var items = await query
            .OrderBy(g => g.Title)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(g => new GameDto
            {
                Id            = g.Id,
                Title         = g.Title,
                Description   = g.Description,
                CoverImageUrl = g.CoverImageUrl,
                ReleaseDate   = g.ReleaseDate,
                Developer     = g.Developer,
                Publisher     = g.Publisher,
                Platform      = g.Platform,
                AverageRating = g.AverageRating,
                Genres        = g.GameGenres
                                 .Select(gg => gg.Genre.Name)
                                 .ToList()
            })
            .ToListAsync();

        return new PagedResult<GameDto>
        {
            Items      = items,
            TotalCount = totalCount,
            Page       = page,
            PageSize   = pageSize
        };
    }

    // ------------------------------------------------------------------ //
    //  GetGameByIdAsync — detail view with social counters                 //
    // ------------------------------------------------------------------ //

    public async Task<GameDetailsDto?> GetGameByIdAsync(int id, int? currentUserId)
    {
        // First query: project the game + genres + favorites count
        // into an anonymous type so we stay in a single round-trip.
        var raw = await _context.Games
            .Where(g => g.Id == id)
            .Select(g => new
            {
                g.Id,
                g.Title,
                g.Description,
                g.CoverImageUrl,
                g.ReleaseDate,
                g.Developer,
                g.Publisher,
                g.Platform,
                g.AverageRating,
                Genres         = g.GameGenres.Select(gg => gg.Genre.Name).ToList(),
                FavoritesCount = g.Favorites.Count
            })
            .FirstOrDefaultAsync();

        if (raw is null) return null;

        // Second query (only when a user is logged in): check their favorite.
        // Avoids loading the whole Favorites collection into memory.
        var isFavorite = currentUserId.HasValue
            && await _context.Favorites
                   .AnyAsync(f => f.GameId == id && f.UserId == currentUserId.Value);

        return new GameDetailsDto
        {
            Id             = raw.Id,
            Title          = raw.Title,
            Description    = raw.Description,
            CoverImageUrl  = raw.CoverImageUrl,
            ReleaseDate    = raw.ReleaseDate,
            Developer      = raw.Developer,
            Publisher      = raw.Publisher,
            Platform       = raw.Platform,
            AverageRating  = raw.AverageRating,
            Genres         = raw.Genres,
            FavoritesCount = raw.FavoritesCount,
            IsFavorite     = isFavorite
        };
    }

    // ------------------------------------------------------------------ //
    //  GetGenresAsync                                                      //
    // ------------------------------------------------------------------ //

    public async Task<List<GenreDto>> GetGenresAsync() =>
        await _context.Genres
            .OrderBy(g => g.Name)
            .Select(g => new GenreDto { Id = g.Id, Name = g.Name })
            .ToListAsync();
}