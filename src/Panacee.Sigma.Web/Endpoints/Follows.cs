using Panacee.Sigma.Application.Connections;
using Panacee.Sigma.Application.Follows.Commands;
using Panacee.Sigma.Application.Follows.Models;
using Panacee.Sigma.Application.Follows.Queries;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class Follows : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        // Static/prefix routes first so they are not captured by {userId}.
        groupBuilder.MapGet(GetPendingFollowRequests, "pending").RequireAuthorization();
        groupBuilder.MapGet(GetFollowStatus, "status/{userId}").RequireAuthorization();
        groupBuilder.MapPost(AcceptFollowRequest, "requests/{requestId:int}/accept").RequireAuthorization();
        groupBuilder.MapPost(RejectFollowRequest, "requests/{requestId:int}/reject").RequireAuthorization();
        groupBuilder.MapDelete(CancelFollowRequest, "requests/{requestId:int}").RequireAuthorization();
        groupBuilder.MapPost(FollowUser, "{userId}").RequireAuthorization();
        groupBuilder.MapDelete(UnfollowUser, "{userId}").RequireAuthorization();
        groupBuilder.MapGet(GetFollowerCount, "{userId}/followers/count");
        groupBuilder.MapGet(GetFollowingCount, "{userId}/following/count");
        groupBuilder.MapGet(CheckIsFollowing, "check/{userId}").RequireAuthorization();
        groupBuilder.MapGet(GetMutualConnections, "{userId}/mutual").RequireAuthorization();
        groupBuilder.MapGet(GetFollowersList, "{userId}/followers").RequireAuthorization();
        groupBuilder.MapGet(GetFollowingList, "{userId}/following").RequireAuthorization();
        groupBuilder.MapGet(GetTrendingAccounts, "trending").RequireAuthorization();
        groupBuilder.MapGet(GetSuggestedAccounts, "suggested").RequireAuthorization();
    }

    public async Task<IResult> FollowUser(ISender sender, string userId)
    {
        var r = await sender.Send(new FollowUserCommand(userId));
        return Results.Ok(
            new
            {
                outcome = (int)r.Outcome,
                r.FollowRequestId
            });
    }

    public async Task<IResult> AcceptFollowRequest(ISender sender, int requestId)
    {
        await sender.Send(new AcceptFollowRequestCommand(requestId));
        return Results.Ok();
    }

    public async Task<IResult> RejectFollowRequest(ISender sender, int requestId)
    {
        await sender.Send(new RejectFollowRequestCommand(requestId));
        return Results.Ok();
    }

    public async Task<IResult> CancelFollowRequest(ISender sender, int requestId)
    {
        await sender.Send(new CancelFollowRequestCommand(requestId));
        return Results.Ok();
    }

    public async Task<FollowStatusDto> GetFollowStatus(ISender sender, string userId) =>
        await sender.Send(new GetFollowStatusQuery(userId));

    public async Task<PendingFollowsBundle> GetPendingFollowRequests(ISender sender) =>
        await sender.Send(new GetPendingFollowRequestsQuery());

    public async Task<IResult> UnfollowUser(ISender sender, string userId)
    {
        await sender.Send(new UnfollowUserCommand(userId));
        return Results.Ok();
    }

    public async Task<int> GetFollowerCount(ISender sender, string userId)
    {
        return await sender.Send(new GetFollowerCountQuery(userId));
    }

    public async Task<int> GetFollowingCount(ISender sender, string userId)
    {
        return await sender.Send(new GetFollowingCountQuery(userId));
    }

    public async Task<bool> CheckIsFollowing(ISender sender, string userId)
    {
        return await sender.Send(new CheckIsFollowingQuery(userId));
    }

    public async Task<List<MutualConnectionDto>> GetMutualConnections(ISender sender, string userId)
    {
        return await sender.Send(new GetMutualConnectionsQuery(userId));
    }

    public async Task<List<ProfileListItemDto>> GetFollowersList(
        ISender sender,
        string userId,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50) =>
        await sender.Send(new GetFollowersListQuery(userId, skip, take));

    public async Task<List<ProfileListItemDto>> GetFollowingList(
        ISender sender,
        string userId,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50) =>
        await sender.Send(new GetFollowingListQuery(userId, skip, take));

    public async Task<List<ProfileListItemDto>> GetTrendingAccounts(
        ISender sender,
        [FromQuery] int take = 24) =>
        await sender.Send(new GetTrendingAccountsQuery(take));

    public async Task<List<ProfileListItemDto>> GetSuggestedAccounts(
        ISender sender,
        [FromQuery] int kind = 0,
        [FromQuery] int take = 30) =>
        await sender.Send(new GetSuggestedAccountsQuery((SuggestedAccountsKind)kind, take));
}
