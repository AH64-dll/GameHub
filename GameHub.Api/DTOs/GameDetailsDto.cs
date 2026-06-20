// DTOs/GameDetailsDto.cs
namespace GameHub.DTOs;

public class GameDetailsDto : GameDto
{
    /// <summary>Total number of users who have favorited this game.</summary>
    public int FavoritesCount { get; set; }

    /// <summary>
    /// Whether the currently authenticated user has favorited this game.
    /// Always false when the caller is unauthenticated.
    /// </summary>
    public bool IsFavorite { get; set; }
}