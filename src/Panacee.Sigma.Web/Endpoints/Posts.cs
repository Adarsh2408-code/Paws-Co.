using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Posts.Commands.CreatePost;
using Panacee.Sigma.Application.Posts.Commands.DeletePost;
using Panacee.Sigma.Application.Posts.Commands.RecordPostView;
using Panacee.Sigma.Application.Posts.Commands.UpdatePost;
using Panacee.Sigma.Application.Posts.Queries.GetPostById;
using Panacee.Sigma.Application.Posts.Queries.GetPostCollaborators;
using Panacee.Sigma.Application.Posts.Queries.GetPosts;
using Panacee.Sigma.Domain.Enums;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Web.Endpoints;

public class Posts : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetPosts).RequireAuthorization();
        groupBuilder.MapGet(GetMyDrafts, "drafts").RequireAuthorization();
        groupBuilder.MapGet(GetPostById, "{id:int}").RequireAuthorization();
        groupBuilder.MapGet(GetPostCollaborators, "{id:int}/collaborators").RequireAuthorization();
        groupBuilder.MapPost(CreatePost).RequireAuthorization().DisableAntiforgery();
        groupBuilder.MapPatch(UpdatePost, "{id}").RequireAuthorization();
        groupBuilder.MapDelete(DeletePost, "{id}").RequireAuthorization();
        groupBuilder.MapPatch(UpdateLikeCount, "{id}/like").RequireAuthorization();
        groupBuilder.MapPost(Repost, "{id}/repost").RequireAuthorization();

        groupBuilder.MapPost(RecordPostView, "{id:int}/view").RequireAuthorization();

        groupBuilder.MapPost(CreatePostWithMedia, "with-media").RequireAuthorization().DisableAntiforgery();
    }

    [EndpointName(nameof(GetPosts))]
    [EndpointSummary("Get Posts")]
    [EndpointDescription("Retrieves a list of posts. If userId is provided, returns posts for that user. Otherwise, returns the feed.")]
    public async Task<Ok<List<PostDto>>> GetPosts(
        ISender sender,
        [FromQuery] string? userId,
        [FromQuery] int? postType,
        [FromQuery] int? take,
        [FromQuery] int skip = 0,
        [FromQuery] bool draftsOnly = false)
    {
        var result = await sender.Send(new GetPostsQuery
        {
            UserId = userId,
            PostType = postType.HasValue ? (PostType)postType.Value : null,
            Take = take,
            Skip = skip,
            DraftsOnly = draftsOnly,
        });
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetMyDrafts))]
    [EndpointSummary("Current user draft posts")]
    public async Task<Ok<List<PostDto>>> GetMyDrafts(ISender sender)
    {
        var result = await sender.Send(new GetPostsQuery { DraftsOnly = true, Take = 100, Skip = 0 });
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetPostById))]
    [EndpointSummary("Single post by id")]
    public async Task<Results<Ok<PostDto>, NotFound>> GetPostById(ISender sender, [FromRoute] int id)
    {
        var post = await sender.Send(new GetPostByIdQuery(id));
        return post is null ? TypedResults.NotFound() : TypedResults.Ok(post);
    }

    [EndpointName(nameof(GetPostCollaborators))]
    [EndpointSummary("Collaborators on a post (invited / accepted)")]
    public async Task<Ok<List<PostCollaboratorDto>>> GetPostCollaborators(ISender sender, [FromRoute] int id)
    {
        var list = await sender.Send(new GetPostCollaboratorsQuery(id));
        return TypedResults.Ok(list);
    }

    [EndpointName(nameof(CreatePost))]
    [EndpointSummary("Create Post")]
    [EndpointDescription("Creates a new text-only post or a post with a pre-existing media URL.")]
    public async Task<Created<int>> CreatePost(ISender sender, CreatePostCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/{nameof(Posts)}/{id}", id);
    }


    [EndpointName(nameof(CreatePostWithMedia))]
    [EndpointSummary("Create Post with Media")]
    [RequestSizeLimit(524288000)] // 500MB
    [EndpointDescription("Creates a new post by uploading an image/media to ImageKit first, then saving the post.")]

    
    public async Task<Results<Created<int>, BadRequest<string>, ProblemHttpResult>> CreatePostWithMedia(
    ISender sender,
    IImageKitService imageKitService,
    [FromForm] IFormFile file,    // Must match the key 'file' in formData
    [FromForm] string content,
    [FromForm] string? hashtags,
    [FromForm] string? location,
    [FromForm] int postType,
    [FromForm] int? visibility,
    [FromForm] string? clientPublishId,
    [FromForm] bool isDraft = false,
    [FromForm] int? courseListingId = null,
    ILogger<Posts> logger = default!)
    {
        try
        {
            string? Mediaurl = null;

            if (file == null || file.Length == 0)
            {
                logger.LogWarning("SendImage rejected: No file uploaded or file is empty.");
                return TypedResults.BadRequest("No file uploaded.");
            }

           

            if (file != null && file.Length > 0)
            {
                //logger.LogInformation("Uploading media for post. Size: {Size} bytes", media.Length);
                //using var ms = new MemoryStream();
                //await media.CopyToAsync(ms);
                //var fileBytes = ms.ToArray();

                using var ms = new MemoryStream();

                logger.LogInformation("Copying file to MemoryStream...");
                await file.CopyToAsync(ms);

                logger.LogInformation("Converting MemoryStream to byte array...");
                var fileBytes = ms.ToArray();

                logger.LogInformation("Calling imageKitService.UploadMediaAsync...");
                //var url = await imageKitService.UploadMediaAsync(fileBytes, file.FileName, "chat-images");

                Mediaurl = await imageKitService.UploadMediaAsync(fileBytes, file.FileName, "posts");
            }

            //if (string.IsNullOrWhiteSpace(content) && string.IsNullOrEmpty(file))
                if (string.IsNullOrWhiteSpace(content) && string.IsNullOrEmpty(Mediaurl))
            {
                return TypedResults.BadRequest("A post must have either content or media.");
            }

            PostVisibility vis = PostVisibility.Public;
            if (visibility is >= 0 and <= 2)
            {
                vis = (PostVisibility)visibility.Value;
            }

            Guid? cp = null;
            if (!string.IsNullOrWhiteSpace(clientPublishId) && Guid.TryParse(clientPublishId, out var gid))
            {
                cp = gid;
            }

            var id = await sender.Send(new CreatePostCommand
            {
                Content = content,
                Hashtags = hashtags,
                Location = location,
                MediaUrl = Mediaurl,
                postType = (PostType)postType,
                Visibility = vis,
                ClientPublishId = cp,
                IsDraft = isDraft,
                CourseListingId = courseListingId,
            });

            return TypedResults.Created($"/{nameof(Posts)}/{id}", id);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error creating post with media");
            return TypedResults.Problem(detail: ex.Message, title: "Failed to create post with media");
        }
    }

    [EndpointName(nameof(UpdatePost))]
    [EndpointSummary("Update Post")]
    [EndpointDescription("Updates a post. Can only be done by the post's author.")]
    public async Task<Results<NoContent, BadRequest>> UpdatePost(ISender sender, int id, UpdatePostCommand command)
    {
        if (id != command.Id)
            return TypedResults.BadRequest();

        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(DeletePost))]
    [EndpointSummary("Delete Post")]
    [EndpointDescription("Deletes a post. Can only be done by the post's author.")]
    public async Task<NoContent> DeletePost(ISender sender, int id)
    {
        await sender.Send(new DeletePostCommand(id));
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(UpdateLikeCount))]
    [EndpointSummary("Update Like Count")]
    [EndpointDescription("Increments or decrements the like count of a post.")]
    public async Task<Results<Ok<int>, BadRequest<string>>> UpdateLikeCount(ISender sender, [FromRoute] int id, [FromQuery] bool increment)
    {
        if (id <= 0) return TypedResults.BadRequest("Invalid Post ID.");
        
        try 
        {
            var result = await sender.Send(new Application.Posts.Commands.UpdatePostLikeCount.UpdatePostLikeCountCommand(id, increment));
            return TypedResults.Ok(result);
        }
        catch (Exception ex)
        {
            return TypedResults.BadRequest(ex.Message);
        }
    }

    [EndpointName(nameof(RecordPostView))]
    [EndpointSummary("Record a unique post view (not counted for own posts).")]
    public async Task<NoContent> RecordPostView(ISender sender, int id)
    {
        await sender.Send(new RecordPostViewCommand(id));
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(Repost))]
    [EndpointSummary("Repost")]
    [EndpointDescription("Shares an original post on the current user's profile feed. Reels/shorts cannot be reposted.")]
    public async Task<Results<Created<int>, NotFound<string>, BadRequest<string>>> Repost(
        ISender sender,
        IApplicationDbContext dbContext,
        [FromRoute] int id)
    {
        var source = await dbContext.Posts.FindAsync(id);
        if (source is null)
        {
            return TypedResults.NotFound("Post not found.");
        }

        if (source.PostType == PostType.Shorts)
        {
            return TypedResults.BadRequest("Reels cannot be reposted.");
        }

        var sourceAuthor = await dbContext.UserDetails
            .Where(u => u.UserId == source.UserId)
            .Select(u => u.UserName)
            .FirstOrDefaultAsync();
        var sourceAuthorHandle = string.IsNullOrWhiteSpace(sourceAuthor) ? "user" : sourceAuthor;

        var repostId = await sender.Send(new CreatePostCommand
        {
            Content = $"Repost from @{sourceAuthorHandle}: {source.Content}",
            Hashtags = source.Hashtags,
            Location = source.Location,
            MediaUrl = source.MediaUrl,
            postType = source.PostType
        });

        return TypedResults.Created($"/{nameof(Posts)}/{repostId}", repostId);
    }
}
