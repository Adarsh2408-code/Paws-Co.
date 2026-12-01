using Panacee.Sigma.Application.StoriesTables;
using Panacee.Sigma.Application.StoriesTables.Commands.CreateStoriesTable;
using Panacee.Sigma.Application.StoriesTables.Commands.DeleteStoriesTable;
using Panacee.Sigma.Application.StoriesTables.Commands.MarkStoryViewed;
using Panacee.Sigma.Application.StoriesTables.Commands.PatchStoriesTable;
using Panacee.Sigma.Application.StoriesTables.Commands.ReplyToStory;
using Panacee.Sigma.Application.StoriesTables.Commands.UpdateStoriesTable;
using Panacee.Sigma.Application.StoriesTables.Queries.GetStoryInsights;
using Panacee.Sigma.Application.StoriesTables.Queries.GetStoriesTableById;
using Panacee.Sigma.Application.StoriesTables.Queries.GetStoriesTables;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class StoriesTableEndpoints : EndpointGroupBase
{
    public override string GroupName => "Stories";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetStoriesTablesEndpoint, "").RequireAuthorization();
        groupBuilder.MapGet(GetStoryInsightsEndpoint, "{id:int}/insights").RequireAuthorization();
        groupBuilder.MapGet(GetStoriesTableByIdEndpoint, "{id:int}").RequireAuthorization();
        groupBuilder.MapPost(MarkStoryViewedEndpoint, "{id:int}/view").RequireAuthorization();
        groupBuilder.MapPost(ReplyToStoryEndpoint, "{id:int}/reply").RequireAuthorization();
        groupBuilder.MapPost(CreateStoriesTableEndpoint, "").RequireAuthorization();
        groupBuilder.MapPut(UpdateStoriesTableEndpoint, "{id:int}").RequireAuthorization();
        groupBuilder.MapPatch(PatchStoriesTableEndpoint, "{id:int}").RequireAuthorization();
        groupBuilder.MapDelete(DeleteStoriesTableEndpoint, "{id:int}").RequireAuthorization();
    }

    [EndpointName(nameof(GetStoriesTablesEndpoint))]
    [EndpointSummary("List story rows")]
    public async Task<Ok<List<StoriesTableDto>>> GetStoriesTablesEndpoint(ISender sender, [FromQuery] int? postId, [FromQuery] bool activeOnly = true)
    {
        var result = await sender.Send(new GetStoriesTablesQuery(postId, activeOnly));
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetStoryInsightsEndpoint))]
    [EndpointSummary("Owner insights: viewers and replies")]
    public async Task<Ok<StoriesTableDto>> GetStoryInsightsEndpoint(ISender sender, [FromRoute] int id)
    {
        var result = await sender.Send(new GetStoryInsightsQuery(id));
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetStoriesTableByIdEndpoint))]
    [EndpointSummary("Get story row by id")]
    public async Task<Ok<StoriesTableDto>> GetStoriesTableByIdEndpoint(ISender sender, [FromRoute] int id)
    {
        var result = await sender.Send(new GetStoriesTableByIdQuery(id));
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(MarkStoryViewedEndpoint))]
    [EndpointSummary("Mark story as viewed by current user")]
    public async Task<NoContent> MarkStoryViewedEndpoint(ISender sender, [FromRoute] int id)
    {
        await sender.Send(new MarkStoryViewedCommand(id));
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(ReplyToStoryEndpoint))]
    [EndpointSummary("Reply to a story")]
    public async Task<Results<NoContent, BadRequest<string>>> ReplyToStoryEndpoint(ISender sender, [FromRoute] int id, [FromBody] ReplyToStoryRequest? request)
    {
        if (id <= 0)
        {
            return TypedResults.BadRequest("Invalid story id.");
        }

        var message = request?.Message?.Trim();
        if (string.IsNullOrWhiteSpace(message))
        {
            return TypedResults.BadRequest("Reply message is required.");
        }

        try
        {
            await sender.Send(new ReplyToStoryCommand
            {
                StoryId = id,
                Message = message,
            });

            return TypedResults.NoContent();
        }
        catch (Exception ex)
        {
            return TypedResults.BadRequest(GetInnermostMessage(ex));
        }
    }

    [EndpointName(nameof(CreateStoriesTableEndpoint))]
    [EndpointSummary("Create story row for a post you own")]
    public async Task<Created<StoriesTableDto>> CreateStoriesTableEndpoint(ISender sender, [FromBody] CreateStoriesTableCommand command)
    {
        var dto = await sender.Send(command);
        return TypedResults.Created($"/api/Stories/{dto.Id}", dto);
    }

    [EndpointName(nameof(UpdateStoriesTableEndpoint))]
    [EndpointSummary("Replace story row fields")]
    public async Task<Results<NoContent, BadRequest>> UpdateStoriesTableEndpoint(ISender sender, [FromRoute] int id, [FromBody] UpdateStoriesTableCommand command)
    {
        if (id != command.Id)
            return TypedResults.BadRequest();

        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(PatchStoriesTableEndpoint))]
    [EndpointSummary("Partially update story row")]
    public async Task<Results<NoContent, BadRequest>> PatchStoriesTableEndpoint(ISender sender, [FromRoute] int id, [FromBody] PatchStoriesTableCommand command)
    {
        if (id != command.Id)
            return TypedResults.BadRequest();

        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(DeleteStoriesTableEndpoint))]
    [EndpointSummary("Delete story row")]
    public async Task<NoContent> DeleteStoriesTableEndpoint(ISender sender, [FromRoute] int id)
    {
        await sender.Send(new DeleteStoriesTableCommand(id));
        return TypedResults.NoContent();
    }

    private static string GetInnermostMessage(Exception ex)
    {
        var current = ex;
        while (current.InnerException is not null)
        {
            current = current.InnerException;
        }

        return string.IsNullOrWhiteSpace(current.Message) ? ex.Message : current.Message;
    }
}

public sealed class ReplyToStoryRequest
{
    public string Message { get; init; } = string.Empty;
}
