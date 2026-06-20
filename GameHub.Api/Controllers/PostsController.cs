using System.Security.Claims;
using GameHub.DTOs;
using GameHub.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GameHub.Controllers;

[ApiController]
[Route("api/posts")]
public class PostsController : ControllerBase
{
    private readonly IPostService _postService;
    private readonly IVoteService _voteService;

    public PostsController(IPostService postService, IVoteService voteService)
    {
        _postService = postService;
        _voteService = voteService;
    }

    // Optional — used by the public GET endpoints, same pattern as
    // GamesController.GetGameById: present and valid → the id; otherwise null.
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
    //  GET /api/posts?sort=&gameId=&page=&pageSize=                        //
    // ------------------------------------------------------------------ //

    /// <summary>Paginated post feed. Public; UserVote is populated if a valid JWT is present.</summary>
    /// <response code="200">Paginated post list.</response>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<PostDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPosts(
        [FromQuery] string sort      = "new",
        [FromQuery] int? gameId      = null,
        [FromQuery] int page         = 1,
        [FromQuery] int pageSize     = 12)
    {
        page     = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var result = await _postService.GetPostsAsync(OptionalCurrentUserId, sort, gameId, page, pageSize);
        return Ok(result);
    }

    // ------------------------------------------------------------------ //
    //  GET /api/posts/{id}                                                 //
    // ------------------------------------------------------------------ //

    /// <summary>Full post detail. Public; UserVote is populated if a valid JWT is present.</summary>
    /// <response code="200">Post detail.</response>
    /// <response code="404">Post not found.</response>
    [HttpGet("{id:int}")]
    [ProducesResponseType(typeof(PostDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPostById(int id)
    {
        var post = await _postService.GetPostByIdAsync(id, OptionalCurrentUserId);

        if (post is null)
            return NotFound(new { message = $"Post with ID {id} was not found." });

        return Ok(post);
    }

    // ------------------------------------------------------------------ //
    //  POST /api/posts                                                     //
    // ------------------------------------------------------------------ //

    /// <summary>Creates a new post.</summary>
    /// <response code="201">Post created.</response>
    /// <response code="400">Validation errors.</response>
    [HttpPost]
    [Authorize]
    [ProducesResponseType(typeof(PostDetailsDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreatePost([FromBody] CreatePostDto dto)
    {
        var post = await _postService.CreatePostAsync(CurrentUserId, dto);
        return StatusCode(StatusCodes.Status201Created, post);
    }

    // ------------------------------------------------------------------ //
    //  PUT /api/posts/{id}                                                 //
    // ------------------------------------------------------------------ //

    /// <summary>Updates a post. Owner-only.</summary>
    /// <response code="200">Updated post.</response>
    /// <response code="403">You don't own this post.</response>
    /// <response code="404">Post not found.</response>
    [HttpPut("{id:int}")]
    [Authorize]
    [ProducesResponseType(typeof(PostDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdatePost(int id, [FromBody] UpdatePostDto dto)
    {
        var result = await _postService.UpdatePostAsync(id, CurrentUserId, dto);

        if (result.Post is not null)
            return Ok(result.Post);

        if (result.Forbidden)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not own this post." });

        return NotFound(new { message = $"Post with ID {id} was not found." });
    }

    // ------------------------------------------------------------------ //
    //  DELETE /api/posts/{id}                                              //
    // ------------------------------------------------------------------ //

    /// <summary>Deletes a post. Owner-only.</summary>
    /// <response code="204">Deleted.</response>
    /// <response code="404">Post not found, or not owned by you.</response>
    [HttpDelete("{id:int}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeletePost(int id)
    {
        var deleted = await _postService.DeletePostAsync(id, CurrentUserId);

        if (!deleted)
            return NotFound(new { message = $"Post with ID {id} was not found, or is not owned by you." });

        return NoContent();
    }

    // ------------------------------------------------------------------ //
    //  POST /api/posts/{id}/vote                                           //
    // ------------------------------------------------------------------ //

    /// <summary>Casts, flips, or toggles off a vote on a post. Returns the updated score and the caller's own vote.</summary>
    /// <response code="200">Updated score and the caller's vote.</response>
    /// <response code="400">VoteType must be 1 or -1.</response>
    /// <response code="404">Post not found.</response>
    [HttpPost("{id:int}/vote")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Vote(int id, [FromBody] VoteDto dto)
    {
        if (dto.VoteType != 1 && dto.VoteType != -1)
            return BadRequest(new { message = "VoteType must be 1 or -1." });

        if (!await _postService.PostExistsAsync(id))
            return NotFound(new { message = $"Post with ID {id} was not found." });

        await _voteService.SetVoteAsync(CurrentUserId, postId: id, commentId: null, dto.VoteType);

        var score    = await _voteService.GetScoreAsync(postId: id, commentId: null);
        var userVote = await _voteService.GetUserVoteAsync(CurrentUserId, postId: id, commentId: null);

        return Ok(new { Score = score, UserVote = userVote });
    }
}
