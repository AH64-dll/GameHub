// DTOs/GameDto.cs
namespace GameHub.DTOs;

public class GameDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? CoverImageUrl { get; set; }
    public DateTime? ReleaseDate { get; set; }
    public string? Developer { get; set; }
    public string? Publisher { get; set; }
    public string? Platform { get; set; }
    public decimal AverageRating { get; set; }
    public List<string> Genres { get; set; } = new();
}