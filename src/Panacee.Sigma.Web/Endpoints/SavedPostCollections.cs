using Panacee.Sigma.Application.SavedPostCollections;
using Panacee.Sigma.Application.SavedPostCollections.Commands.CreateSavedPostCollection;
using Panacee.Sigma.Application.SavedPostCollections.Commands.DeleteSavedPostCollection;
using Panacee.Sigma.Application.SavedPostCollections.Commands.UpdateSavedPostCollection;
using Panacee.Sigma.Application.SavedPostCollections.Queries.GetSavedPostCollections;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class SavedPostCollectionEndpoints : EndpointGroupBase
{
    public override string GroupName => "SavedPostCollections";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetSavedPostCollectionsEndpoint, "").RequireAuthorization();
        groupBuilder.MapPost(CreateSavedPostCollectionEndpoint, "").RequireAuthorization();
        groupBuilder.MapPut(UpdateSavedPostCollectionEndpoint, "{id:int}").RequireAuthorization();
        groupBuilder.MapDelete(DeleteSavedPostCollectionEndpoint, "{id:int}").RequireAuthorization();
    }

    [EndpointName(nameof(GetSavedPostCollectionsEndpoint))]
    [EndpointSummary("Get the current user's saved post collections")]
    public async Task<Ok<List<SavedPostCollectionDto>>> GetSavedPostCollectionsEndpoint(ISender sender, [FromQuery] string? collectionName)
    {
        var result = await sender.Send(new GetSavedPostCollectionsQuery { CollectionName = collectionName });
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(CreateSavedPostCollectionEndpoint))]
    [EndpointSummary("Save a post to a collection")]
    public async Task<Created<int>> CreateSavedPostCollectionEndpoint(ISender sender, [FromBody] CreateSavedPostCollectionCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/api/SavedPostCollections/{id}", id);
    }

    [EndpointName(nameof(UpdateSavedPostCollectionEndpoint))]
    [EndpointSummary("Update a saved post's collection name")]
    public async Task<Results<NoContent, BadRequest>> UpdateSavedPostCollectionEndpoint(ISender sender, [FromRoute] int id, [FromBody] UpdateSavedPostCollectionCommand command)
    {
        if (id != command.Id)
            return TypedResults.BadRequest();

        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(DeleteSavedPostCollectionEndpoint))]
    [EndpointSummary("Remove a post from saved collection")]
    public async Task<NoContent> DeleteSavedPostCollectionEndpoint(ISender sender, [FromRoute] int id)
    {
        await sender.Send(new DeleteSavedPostCollectionCommand(id));
        return TypedResults.NoContent();
    }
}
