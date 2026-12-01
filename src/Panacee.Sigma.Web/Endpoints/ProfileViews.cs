using Panacee.Sigma.Application.ProfileViews.Commands;
using Panacee.Sigma.Application.ProfileViews.Queries;
using MediatR;

namespace Panacee.Sigma.Web.Endpoints;

public class ProfileViews : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(RecordProfileView, "{userId}").RequireAuthorization();
        groupBuilder.MapGet(Insights, "me/insights").RequireAuthorization();
    }

    public async Task<IResult> RecordProfileView(ISender sender, string userId)
    {
        await sender.Send(new RecordProfileViewCommand(userId));
        return Results.Ok();
    }

    public async Task<ProfileInsightsDto> Insights(ISender sender) =>
        await sender.Send(new GetProfileInsightsQuery());
}
