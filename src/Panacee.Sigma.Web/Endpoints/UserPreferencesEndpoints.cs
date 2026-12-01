using Panacee.Sigma.Application.UserPreferences;
using Panacee.Sigma.Application.UserPreferences.Commands.PatchMyUserPreferences;
using Panacee.Sigma.Application.UserPreferences.Commands.ReplaceMyUserInterests;
using Panacee.Sigma.Application.UserPreferences.Queries.GetMyUserInterests;
using Panacee.Sigma.Application.UserPreferences.Queries.GetMyUserPreferences;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using MediatR;

namespace Panacee.Sigma.Web.Endpoints;

public class UserPreferencesEndpoints : EndpointGroupBase
{
    public override string GroupName => "UserPreferences";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetMyPreferences, "me").RequireAuthorization();
        groupBuilder.MapPatch(PatchMyPreferences, "me").RequireAuthorization();
        groupBuilder.MapGet(GetMyInterests, "me/interests").RequireAuthorization();
        groupBuilder.MapPut(ReplaceMyInterests, "me/interests").RequireAuthorization();
    }

    [EndpointName(nameof(GetMyPreferences))]
    [EndpointSummary("Get my preferences")]
    public async Task<Ok<UserPreferencesDto>> GetMyPreferences(ISender sender)
    {
        var dto = await sender.Send(new GetMyUserPreferencesQuery());
        return TypedResults.Ok(dto);
    }

    [EndpointName(nameof(PatchMyPreferences))]
    [EndpointSummary("Patch my preferences")]
    public async Task<Ok<UserPreferencesDto>> PatchMyPreferences(ISender sender, [FromBody] PatchMyUserPreferencesCommand body)
    {
        var dto = await sender.Send(body);
        return TypedResults.Ok(dto);
    }

    [EndpointName(nameof(GetMyInterests))]
    [EndpointSummary("Get my interest tags")]
    public async Task<Ok<IReadOnlyList<string>>> GetMyInterests(ISender sender)
    {
        var list = await sender.Send(new GetMyUserInterestsQuery());
        return TypedResults.Ok(list);
    }

    [EndpointName(nameof(ReplaceMyInterests))]
    [EndpointSummary("Replace my interests (full set)")]
    public async Task<Ok<IReadOnlyList<string>>> ReplaceMyInterests(ISender sender, [FromBody] ReplaceMyUserInterestsRequest body)
    {
        var list = await sender.Send(new ReplaceMyUserInterestsCommand(body.InterestKeys ?? []));
        return TypedResults.Ok(list);
    }
}

public record ReplaceMyUserInterestsRequest(IReadOnlyList<string>? InterestKeys);
