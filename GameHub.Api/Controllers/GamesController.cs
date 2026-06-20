// Controllers/GamesController.cs
using System.Security.Claims;
using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

[ApiController]
[Route("api/games")]
public class GamesController : ControllerBase
{
    private readonly IGameService _gameService;

    public GamesController(IGameService gameService)
    {
        _gameService = gameService;
    }

    // ------------------------------------------------------------------ //
    //  GET /api/games?search=&genreId=&page=&pageSize=                     //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Returns a paginated list of games. All parameters are optional.
    /// pageSize is clamped to [1, 50] server-side.
    /// </summary>
    /// <response code="200">Paginated game list.</response>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<GameDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGames(
        [FromQuery] string? search,
        [FromQuery] int? genreId,
        [FromQuery] int page     = 1,
        [FromQuery] int pageSize = 12)
    {
        page     = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var result = await _gameService.GetGamesAsync(search, genreId, page, pageSize);
        return Ok(result);
    }

    // ------------------------------------------------------------------ //
    //  GET /api/games/genres                                               //
    // ------------------------------------------------------------------ //
    // NOTE: This route MUST be declared before /{id:int} so that the
    // literal segment "genres" is matched first. The :int constraint on
    // the other route already prevents any conflict, but explicit ordering
    // makes the intent clear.

    /// <summary>Returns all genres for use in filter dropdowns.</summary>
    /// <response code="200">List of all genres, alphabetically sorted.</response>
    [HttpGet("genres")]
    [ProducesResponseType(typeof(List<GenreDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGenres()
    {
        var genres = await _gameService.GetGenresAsync();
        return Ok(genres);
    }

    // ------------------------------------------------------------------ //
    //  GET /api/games/{id}                                                 //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Returns full game details.
    /// If a valid JWT is present, IsFavorite reflects the caller's status.
    /// No [Authorize] — unauthenticated callers simply get IsFavorite=false.
    /// </summary>
    /// <response code="200">Game detail with social counters.</response>
    /// <response code="404">Game not found.</response>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(GameDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetGameById(int id)
    {
        // User.FindFirstValue works even without [Authorize]:
        //   - Authenticated request  → returns the claim string
        //   - Unauthenticated        → returns null (no claim present)
        // The JWT middleware validates any token that is present; it only
        // *rejects* requests when [Authorize] forces it to do so.
        int? currentUserId = null;

        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (claim is not null && int.TryParse(claim, out var parsed))
            currentUserId = parsed;

        var game = await _gameService.GetGameByIdAsync(id, currentUserId);

        if (game is null)
            return NotFound(new { message = $"Game with ID {id} was not found." });

        return Ok(game);
    }
}