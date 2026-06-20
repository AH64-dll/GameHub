using System.ComponentModel.DataAnnotations;

namespace GameHub.DTOs;

public class VoteDto
{
    /// <summary>
    /// Must be exactly 1 (upvote) or -1 (downvote). DataAnnotations alone
    /// can't express "only these two values" (a [Range] would let 0 through
    /// too), so the controller validates this explicitly and returns 400
    /// for anything else.
    /// </summary>
    [Required]
    public int VoteType { get; set; }
}
