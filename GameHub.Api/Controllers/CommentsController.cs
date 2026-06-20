using System.Security.Claims;
using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

// No class-level [Route] here: the four endpoints span two different URL
// prefixes (/api/posts/{postId}/comments and /api/comments/...) so each
// action carries its own absolute route. The leading "/" on every
// [Http*] template makes the path absolute, bypassing any class prefix.
[ApiController]
public class CommentsController : ControllerBase
{
    private readonly ICommentService _commentService;
    private readonly IVoteService _voteService;

    public CommentsController(ICommentService commentService, IVoteService voteService)
    {
        _commentService = commentService;
        _voteService    = voteService;
    }

    // Optional — used by the public GET endpoint: present and valid → the
    // id; otherwise null. Mirrors the pattern in PostsController.
    private int? OptionalCurrentUserId
    {
        get
        {
            var claim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return claim is not null && int.TryParse(claim, out var id) ? id : null;
        }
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
    //  GET /api/posts/{postId}/comments                                    //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Returns the nested comment tree for a post. Public; UserVote is
    /// populated on each comment if a valid JWT is present.
    /// </summary>
    /// <response code="200">Nested comment tree (may be empty).</response>
    [HttpGet("/api/posts/{postId:int}/comments")]
    [ProducesResponseType(typeof(List<CommentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetComments(int postId)
    {
        var tree = await _commentService.GetCommentTreeAsync(postId, OptionalCurrentUserId);
        return Ok(tree);
    }

    // ------------------------------------------------------------------ //
    //  POST /api/comments                                                  //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Creates a new top-level comment or reply. PostId is required;
    /// ParentCommentId is optional (null = top-level).
    /// </summary>
    /// <response code="201">Comment created.</response>
    /// <response code="400">ParentCommentId is set but invalid (missing or wrong post).</response>
    /// <response code="404">Post not found.</response>
    [HttpPost("/api/comments")]
    [Authorize]
    [ProducesResponseType(typeof(CommentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateComment([FromBody] CreateCommentDto dto)
    {
        var result = await _commentService.AddCommentAsync(CurrentUserId, dto);

        if (result.PostNotFound)
            return NotFound(new { message = $"Post with ID {dto.PostId} was not found." });

        if (result.InvalidParent)
            return BadRequest(new { message = "Parent comment does not exist or does not belong to the specified post." });

        return StatusCode(StatusCodes.Status201Created, result.Comment);
    }

    // ------------------------------------------------------------------ //
    //  DELETE /api/comments/{id}                                           //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Soft-deletes a comment (sets Content to "[deleted]"). Replies are
    /// preserved. Owner-only.
    /// </summary>
    /// <response code="204">Comment soft-deleted.</response>
    /// <response code="403">You do not own this comment.</response>
    /// <response code="404">Comment not found.</response>
    [HttpDelete("/api/comments/{id:int}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteComment(int id)
    {
        var result = await _commentService.DeleteCommentAsync(id, CurrentUserId);

        if (result.Forbidden)
            return StatusCode(StatusCodes.Status403Forbidden,
                new { message = "You do not own this comment." });

        if (!result.Success)
            return NotFound(new { message = $"Comment with ID {id} was not found." });

        return NoContent();
    }

    // ------------------------------------------------------------------ //
    //  POST /api/comments/{id}/vote                                        //
    // ------------------------------------------------------------------ //

    /// <summary>
    /// Casts, flips, or toggles off a vote on a comment. Behaviour is
    /// identical to the post vote endpoint: same direction → toggle off,
    /// opposite direction → flip, no prior vote → create.
    /// Returns the updated Score and the caller's current vote.
    /// </summary>
    /// <response code="200">Updated score and the caller's vote.</response>
    /// <response code="400">VoteType must be 1 or -1.</response>
    /// <response code="404">Comment not found.</response>
    [HttpPost("/api/comments/{id:int}/vote")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Vote(int id, [FromBody] VoteDto dto)
    {
        if (dto.VoteType != 1 && dto.VoteType != -1)
            return BadRequest(new { message = "VoteType must be 1 or -1." });

        if (!await _commentService.CommentExistsAsync(id))
            return NotFound(new { message = $"Comment with ID {id} was not found." });

        await _voteService.SetVoteAsync(CurrentUserId, postId: null, commentId: id, dto.VoteType);

        var score    = await _voteService.GetScoreAsync(postId: null, commentId: id);
        var userVote = await _voteService.GetUserVoteAsync(CurrentUserId, postId: null, commentId: id);

        return Ok(new { Score = score, UserVote = userVote });
    }
}
