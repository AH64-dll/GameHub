using System.Security.Claims;
using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

[ApiController]
[Route("api/favorites")]
[Authorize]
public class FavoritesController : ControllerBase
{
    private readonly IFavoriteService _favoriteService;

    public FavoritesController(IFavoriteService favoriteService)
    {
        _favoriteService = favoriteService;
    }

    private int CurrentUserId
    {
        get
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (claim is null || !int.TryParse(claim, out var id))
                throw new UnauthorizedAccessException("Invalid or missing user identifier in token.");
            return id;
        }
    }

    // ------------------------------------------------------------------ //
    //  GET /api/favorites                                                  //
    // ------------------------------------------------------------------ //

    /// <summary>Returns the current user's favorited games.</summary>
    /// <response code="200">List of favorited games.</response>
    [HttpGet]
    [ProducesResponseType(typeof(List<GameDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFavorites()
    {
        var favorites = await _favoriteService.GetFavoritesAsync(CurrentUserId);
        return Ok(favorites);
    }

    // ------------------------------------------------------------------ //
    //  POST /api/favorites/{gameId}                                        //
    // ------------------------------------------------------------------ //

    /// <summary>Adds a game to the current user's favorites. Idempotent.</summary>
    /// <response code="204">Favorited (or already was).</response>
    /// <response code="404">Game not found.</response>
    [HttpPost("{gameId:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddFavorite(int gameId)
    {
        var added = await _favoriteService.AddFavoriteAsync(CurrentUserId, gameId);

        if (!added)
            return NotFound(new { message = $"Game with ID {gameId} was not found." });

        return NoContent();
    }

    // ------------------------------------------------------------------ //
    //  DELETE /api/favorites/{gameId}                                      //
    // ------------------------------------------------------------------ //

    /// <summary>Removes a game from the current user's favorites.</summary>
    /// <response code="204">Removed.</response>
    /// <response code="404">Game wasn't favorited.</response>
    [HttpDelete("{gameId:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveFavorite(int gameId)
    {
        var removed = await _favoriteService.RemoveFavoriteAsync(CurrentUserId, gameId);

        if (!removed)
            return NotFound(new { message = $"Game with ID {gameId} is not in your favorites." });

        return NoContent();
    }
}
