using Panacee.Sigma.Application.Comments;
using Panacee.Sigma.Application.Comments.Commands.CreateComment;
using Panacee.Sigma.Application.Comments.Commands.SoftRemoveComment;
using Panacee.Sigma.Application.Comments.Commands.UpdateComment;
using Panacee.Sigma.Application.Comments.Commands.ToggleCommentLike;
using Panacee.Sigma.Application.Comments.Queries.GetCommentsByPost;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using MediatR;

namespace Panacee.Sigma.Web.Endpoints;

public class Comments : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetCommentsForPost, "post/{postId:int}").RequireAuthorization();
        groupBuilder.MapPost(CreateComment, "").RequireAuthorization();
        groupBuilder.MapPatch(UpdateComment, "{id:int}").RequireAuthorization();
        groupBuilder.MapPatch(ToggleCommentLike, "{id:int}/like").RequireAuthorization();
        groupBuilder.MapDelete(RemoveComment, "{id:int}").RequireAuthorization();
    }

    [EndpointName(nameof(GetCommentsForPost))]
    [EndpointSummary("Get comments for a post")]
    public async Task<Ok<List<CommentDto>>> GetCommentsForPost(ISender sender, int postId)
    {
        var result = await sender.Send(new GetCommentsByPostQuery(postId));
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(CreateComment))]
    [EndpointSummary("Add a comment to a post")]
    public async Task<Created<CommentDto>> CreateComment(ISender sender, CreateCommentCommand command)
    {
        var dto = await sender.Send(command);
        return TypedResults.Created($"/api/{nameof(Comments)}/{dto.Id}", dto);
    }

    [EndpointName(nameof(UpdateComment))]
    [EndpointSummary("Update comment body")]
    [EndpointDescription("Updates a comment. Only the author can edit.")]
    public async Task<Results<NoContent, BadRequest>> UpdateComment(ISender sender, int id, UpdateCommentCommand command)
    {
        if (id != command.Id)
            return TypedResults.BadRequest();

        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(ToggleCommentLike))]
    [EndpointSummary("Toggle comment like")]
    [EndpointDescription("Adds or removes the current user's like on a comment (like-only). Returns updated count and liked state.")]
    public async Task<Results<Ok<CommentLikeStateDto>, BadRequest<string>>> ToggleCommentLike(ISender sender, [FromRoute] int id)
    {
        if (id <= 0)
            return TypedResults.BadRequest("Invalid comment ID.");

        try
        {
            var result = await sender.Send(new ToggleCommentLikeCommand(id));
            return TypedResults.Ok(result);
        }
        catch (Exception ex)
        {
            return TypedResults.BadRequest(ex.Message);
        }
    }

    [EndpointName(nameof(RemoveComment))]
    [EndpointSummary("Soft-remove own comment")]
    public async Task<NoContent> RemoveComment(ISender sender, int id)
    {
        await sender.Send(new SoftRemoveCommentCommand(id));
        return TypedResults.NoContent();
    }
}
