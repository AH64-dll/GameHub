using GameHub.Data;
using GameHub.DTOs;
using GameHub.Models;
using Microsoft.EntityFrameworkCore;

namespace GameHub.Services;

public class FavoriteService : IFavoriteService
{
    private readonly ApplicationDbContext _context;

    public FavoriteService(ApplicationDbContext context)
    {
        _context = context;
    }

    // ------------------------------------------------------------------ //
    //  GetFavoritesAsync                                                   //
    // ------------------------------------------------------------------ //

    public async Task<List<GameDto>> GetFavoritesAsync(int userId) =>
        await _context.Favorites
            .Where(f => f.UserId == userId)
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

    // ------------------------------------------------------------------ //
    //  AddFavoriteAsync                                                    //
    // ------------------------------------------------------------------ //

    public async Task<bool> AddFavoriteAsync(int userId, int gameId)
    {
        bool gameExists = await _context.Games.AnyAsync(g => g.Id == gameId);
        if (!gameExists)
            return false;

        bool alreadyFavorited = await _context.Favorites
            .AnyAsync(f => f.UserId == userId && f.GameId == gameId);

        // Idempotent: favoriting something already favorited is a success,
        // not an error, and we don't want a duplicate-key exception on the
        // composite PK.
        if (alreadyFavorited)
            return true;

        _context.Favorites.Add(new Favorite
        {
            UserId  = userId,
            GameId  = gameId,
            AddedAt = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
        return true;
    }

    // ------------------------------------------------------------------ //
    //  RemoveFavoriteAsync                                                 //
    // ------------------------------------------------------------------ //

    public async Task<bool> RemoveFavoriteAsync(int userId, int gameId)
    {
        var favorite = await _context.Favorites
            .FirstOrDefaultAsync(f => f.UserId == userId && f.GameId == gameId);

        if (favorite is null)
            return false;

        _context.Favorites.Remove(favorite);
        await _context.SaveChangesAsync();
        return true;
    }
}
