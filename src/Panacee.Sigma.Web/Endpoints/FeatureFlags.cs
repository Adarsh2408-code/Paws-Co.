using Panacee.Sigma.Application.FeatureFlags.Commands.SetFeatureFlag;
using Panacee.Sigma.Application.FeatureFlags.Queries.GetFeatureFlags;
using Panacee.Sigma.Application.FeatureFlags.Queries.GetFeatureFlag;
using Panacee.Sigma.Domain.Constants;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class FeatureFlags : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        // Public: client bootstrap flags
        groupBuilder.MapGet(GetFeatureFlags, "").AllowAnonymous();

        // Admin: toggle a feature flag (audited)
        groupBuilder.MapPut(SetFeatureFlag, "{key}")
            .RequireAuthorization()
            .RequireAuthorization(Policies.FeatureFlagManage);
    }

    [EndpointName(nameof(GetFeatureFlags))]
    [EndpointSummary("Get all feature flags")]
    [EndpointDescription("Returns all feature flags and their enabled state. Public endpoint used by clients for bootstrapping.")]
    public async Task<Ok<IDictionary<string, bool>>> GetFeatureFlags(ISender sender)
    {
        var flags = await sender.Send(new GetFeatureFlagsQuery());
        return TypedResults.Ok(flags);
    }

    [EndpointName(nameof(SetFeatureFlag))]
    [EndpointSummary("Set a feature flag")]
    [EndpointDescription("Enables or disables a feature flag. Requires the FeatureFlagManage policy (Administrator). Writes an audit record.")]
    public async Task<Results<Ok, NotFound, BadRequest>> SetFeatureFlag(
        ISender sender,
        string key,
        [FromBody] SetFeatureFlagRequest request)
    {
        if (string.IsNullOrWhiteSpace(key))
        {
            return TypedResults.BadRequest();
        }

        await sender.Send(new SetFeatureFlagCommand(key, request.IsEnabled, request.Description, request.UpdatedBy));
        return TypedResults.Ok();
    }
}

public sealed class SetFeatureFlagRequest
{
    public bool IsEnabled { get; set; }
    public string? Description { get; set; }
    public string? UpdatedBy { get; set; }
}
