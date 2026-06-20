// Services/IGameService.cs
using GameHub.DTOs;

namespace GameHub.Services;

/// <summary>
/// Generic envelope returned by paginated list endpoints.
/// TotalPages is computed from TotalCount and PageSize.
/// </summary>
public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => PageSize > 0
        ? (int)Math.Ceiling((double)TotalCount / PageSize)
        : 0;
    public bool HasPreviousPage => Page > 1;
    public bool HasNextPage => Page < TotalPages;
}

public interface IGameService
{
    /// <summary>
    /// Returns a paginated list of games, optionally filtered by title
    /// (case-insensitive contains) and/or genre.
    /// </summary>
    Task<PagedResult<GameDto>> GetGamesAsync(
        string? search,
        int? genreId,
        int page,
        int pageSize);

    /// <summary>
    /// Returns full game details including social counters.
    /// <paramref name="currentUserId"/> is null for unauthenticated callers;
    /// IsFavorite will be false in that case.
    /// Returns null when the game does not exist.
    /// </summary>
    Task<GameDetailsDto?> GetGameByIdAsync(int id, int? currentUserId);

    /// <summary>Returns all genres ordered alphabetically (for filter dropdowns).</summary>
    Task<List<GenreDto>> GetGenresAsync();
}