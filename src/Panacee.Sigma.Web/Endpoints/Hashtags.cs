using Panacee.Sigma.Application.Hashtags;
using Panacee.Sigma.Application.Hashtags.Commands.SyncPostHashtags;
using Panacee.Sigma.Application.Hashtags.Queries.GetHashtags;
using Panacee.Sigma.Application.Hashtags.Queries.GetPostHashtags;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class Hashtags : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetHashtagsEndpoint, "").RequireAuthorization();
        groupBuilder.MapGet(GetPostHashtagsEndpoint, "post/{postId:int}").RequireAuthorization();
        groupBuilder.MapPut(SyncPostHashtagsEndpoint, "post/{postId:int}").RequireAuthorization();
    }

    [EndpointName(nameof(GetHashtagsEndpoint))]
    public async Task<Ok<List<HashtagDto>>> GetHashtagsEndpoint(
        ISender sender,
        [FromQuery] string? search,
        [FromQuery] int take = 20)
    {
        var result = await sender.Send(new GetHashtagsQuery
        {
            Search = search,
            Take = take
        });

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetPostHashtagsEndpoint))]
    public async Task<Ok<List<HashtagDto>>> GetPostHashtagsEndpoint(ISender sender, [FromRoute] int postId)
    {
        var result = await sender.Send(new GetPostHashtagsQuery(postId));
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(SyncPostHashtagsEndpoint))]
    public async Task<Ok<List<HashtagDto>>> SyncPostHashtagsEndpoint(
        ISender sender,
        [FromRoute] int postId,
        [FromBody] SyncPostHashtagsBody body)
    {
        var result = await sender.Send(new SyncPostHashtagsCommand
        {
            PostId = postId,
            Tags = body.Tags
        });

        return TypedResults.Ok(result);
    }

    public sealed class SyncPostHashtagsBody
    {
        public List<string> Tags { get; init; } = [];
    }
}
