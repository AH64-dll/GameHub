using GameHub.DTOs;

namespace GameHub.Services;

public interface IRecommendationService
{
    /// <summary>
    /// Recommends up to <paramref name="limit"/> games for the user.
    /// Cold-start (no favorites yet): top-rated games overall.
    /// Otherwise: scored by genre overlap with the user's existing favorites,
    /// excluding games already favorited, tie-broken by AverageRating.
    /// </summary>
    Task<List<GameDto>> GetRecommendationsAsync(int userId, int limit = 10);
}
