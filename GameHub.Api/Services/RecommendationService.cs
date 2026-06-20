using GameHub.Data;
using GameHub.DTOs;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class RecommendationService : IRecommendationService
{
    private readonly ApplicationDbContext _context;

    public RecommendationService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  GetRecommendationsAsync                                             //
    // ------------------------------------------------------------------ //

    public async Task<List<GameDto>> GetRecommendationsAsync(int userId, int limit = 10)
    {
        // Step 1: the user's favorite game ids.
        var favoriteGameIds = await _context.Favorites
            .Where(f => f.UserId == userId)
            .Select(f => f.GameId)
            .ToListAsync();

        // Step 2: cold start — nothing favorited yet, fall back to top-rated.
        if (favoriteGameIds.Count == 0)
            return await GetTopRatedAsync(limit);

        // Step 3: genre weights = how many of the user's favorited games
        // belong to each genre. Grouped in SQL, materialized into a small
        // in-memory dictionary since step 4's scoring needs to look it up
        // per-candidate-game in a way EF can't translate to SQL.
        var genreWeightRows = await _context.GameGenres
            .Where(gg => favoriteGameIds.Contains(gg.GameId))
            .GroupBy(gg => gg.GenreId)
            .Select(g => new { GenreId = g.Key, Weight = g.Count() })
            .ToListAsync();

        var genreWeights = genreWeightRows.ToDictionary(x => x.GenreId, x => x.Weight);

        // Step 4: every game NOT already favorited, with enough genre info
        // to score it (GenreIds) and enough to build the final DTO
        // (GenreNames). One round trip; scoring happens in memory below.
        var candidates = await _context.Games
            .Where(g => !favoriteGameIds.Contains(g.Id))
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
                GenreIds   = g.GameGenres.Select(gg => gg.GenreId).ToList(),
                GenreNames = g.GameGenres.Select(gg => gg.Genre.Name).ToList()
            })
            .ToListAsync();

        // Step 5: score = sum of genre weights for each candidate's genres;
        // take the top `limit`, tie-broken by AverageRating descending.
        return candidates
            .Select(g => new
            {
                Game  = g,
                Score = g.GenreIds.Sum(genreId => genreWeights.TryGetValue(genreId, out var w) ? w : 0)
            })
            .OrderByDescending(x => x.Score)
            .ThenByDescending(x => x.Game.AverageRating)
            .Take(limit)
            .Select(x => new GameDto
            {
                Id            = x.Game.Id,
                Title         = x.Game.Title,
                Description   = x.Game.Description,
                CoverImageUrl = x.Game.CoverImageUrl,
                ReleaseDate   = x.Game.ReleaseDate,
                Developer     = x.Game.Developer,
                Publisher     = x.Game.Publisher,
                Platform      = x.Game.Platform,
                AverageRating = x.Game.AverageRating,
                Genres        = x.Game.GenreNames
            })
            .ToList();
    }

    // ------------------------------------------------------------------ //
    //  Cold-start fallback — top N games by AverageRating                 //
    // ------------------------------------------------------------------ //

    private async Task<List<GameDto>> GetTopRatedAsync(int limit) =>
        await _context.Games
            .OrderByDescending(g => g.AverageRating)
            .Take(limit)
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
                Genres        = g.GameGenres.Select(gg => gg.Genre.Name).ToList()
            })
            .ToListAsync();
}
