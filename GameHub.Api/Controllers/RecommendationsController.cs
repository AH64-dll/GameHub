using System.Security.Claims;
using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

[ApiController]
[Route("api/recommendations")]
[Authorize]
public class RecommendationsController : ControllerBase
{
    private readonly IRecommendationService _recommendationService;

    public RecommendationsController(IRecommendationService recommendationService)
    {
        _recommendationService = recommendationService;
    }

    // ------------------------------------------------------------------ //
    //  GET /api/recommendations?limit=10                                   //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Returns up to <paramref name="limit"/> recommended games for the
    /// current user (genre-weighted by their favorites, or top-rated if
    /// they haven't favorited anything yet).
    /// </summary>
    /// <response code="200">List of recommended games.</response>
    [HttpGet]
    [ProducesResponseType(typeof(List<GameDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRecommendations([FromQuery] int limit = 10)
    {
        limit = Math.Clamp(limit, 1, 50);

        var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (claim is null || !int.TryParse(claim, out var userId))
            throw new UnauthorizedAccessException("Invalid or missing user identifier in token.");

        var recommendations = await _recommendationService.GetRecommendationsAsync(userId, limit);
        return Ok(recommendations);
    }
}
