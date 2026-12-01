using Panacee.Sigma.Application.Connections;
using Panacee.Sigma.Application.Connections.Commands;
using Panacee.Sigma.Application.Connections.Queries;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class Connections : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(SendRequest, "{userId}/request").RequireAuthorization();
        groupBuilder.MapPost(Accept, "requests/{requestId:int}/accept").RequireAuthorization();
        groupBuilder.MapPost(Reject, "requests/{requestId:int}/reject").RequireAuthorization();
        groupBuilder.MapDelete(Cancel, "requests/{requestId:int}").RequireAuthorization();
        groupBuilder.MapDelete(Remove, "partner/{userId}").RequireAuthorization();
        groupBuilder.MapGet(Status, "status/{userId}").RequireAuthorization();
        groupBuilder.MapGet(Pending, "pending").RequireAuthorization();
        groupBuilder.MapGet(AcceptedList, "{userId}/accepted").RequireAuthorization();
        groupBuilder.MapGet(Count, "{userId}/count").RequireAuthorization();
        groupBuilder.MapGet(SearchMine, "me/search").RequireAuthorization();
    }

    public async Task<IResult> SendRequest(ISender sender, string userId)
    {
        var id = await sender.Send(new SendConnectionRequestCommand(userId));
        return Results.Ok(new { id });
    }

    public async Task<IResult> Accept(ISender sender, int requestId)
    {
        await sender.Send(new AcceptConnectionRequestCommand(requestId));
        return Results.Ok();
    }

    public async Task<IResult> Reject(ISender sender, int requestId)
    {
        await sender.Send(new RejectConnectionRequestCommand(requestId));
        return Results.Ok();
    }

    public async Task<IResult> Cancel(ISender sender, int requestId)
    {
        await sender.Send(new CancelConnectionRequestCommand(requestId));
        return Results.Ok();
    }

    public async Task<IResult> Remove(ISender sender, string userId)
    {
        await sender.Send(new RemoveConnectionCommand(userId));
        return Results.Ok();
    }

    public async Task<ConnectionStatusDto> Status(ISender sender, string userId) =>
        await sender.Send(new GetConnectionStatusQuery(userId));

    public async Task<PendingConnectionsBundle> Pending(ISender sender) =>
        await sender.Send(new GetPendingConnectionRequestsQuery());

    public async Task<List<ProfileListItemDto>> AcceptedList(
        ISender sender,
        string userId,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50) =>
        await sender.Send(new GetAcceptedConnectionsQuery(userId, skip, take));

    public async Task<int> Count(ISender sender, string userId) =>
        await sender.Send(new GetConnectionCountQuery(userId));

    public async Task<List<ProfileListItemDto>> SearchMine(
        ISender sender,
        [FromQuery] string? q = null,
        [FromQuery] AccountType? accountType = null,
        [FromQuery] bool? verifiedOnly = null,
        [FromQuery] int take = 40) =>
        await sender.Send(new SearchMyConnectionsQuery(q, accountType, verifiedOnly, take));
}
