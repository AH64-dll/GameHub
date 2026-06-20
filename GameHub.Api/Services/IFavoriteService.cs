using GameHub.DTOs;

namespace GameHub.Services;

public interface IFavoriteService
{
    /// <summary>Returns the games the given user has favorited.</summary>
    Task<List<GameDto>> GetFavoritesAsync(int userId);

    /// <summary>
    /// Favorites a game for the user. Idempotent — calling this again for an
    /// already-favorited game is a no-op that still returns true.
    /// Returns false if the game does not exist.
    /// </summary>
    Task<bool> AddFavoriteAsync(int userId, int gameId);

    /// <summary>
    /// Removes a game from the user's favorites.
    /// Returns false if the game wasn't favorited (or doesn't exist).
    /// </summary>
    Task<bool> RemoveFavoriteAsync(int userId, int gameId);
}
