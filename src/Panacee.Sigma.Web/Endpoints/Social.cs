using Panacee.Sigma.Application.Connections;
using Panacee.Sigma.Application.Social.Commands;
using Panacee.Sigma.Application.Social.Queries;
using MediatR;

namespace Panacee.Sigma.Web.Endpoints;

public class Social : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(Block, "block/{userId}").RequireAuthorization();
        groupBuilder.MapDelete(Unblock, "block/{userId}").RequireAuthorization();
        groupBuilder.MapGet(BlockedList, "blocked").RequireAuthorization();
        groupBuilder.MapPost(Mute, "mute/{userId}").RequireAuthorization();
        groupBuilder.MapDelete(Unmute, "mute/{userId}").RequireAuthorization();
    }

    public async Task<IResult> Block(ISender sender, string userId)
    {
        await sender.Send(new BlockUserCommand(userId));
        return Results.Ok();
    }

    public async Task<IResult> Unblock(ISender sender, string userId)
    {
        await sender.Send(new UnblockUserCommand(userId));
        return Results.Ok();
    }

    public async Task<List<ProfileListItemDto>> BlockedList(ISender sender) =>
        await sender.Send(new GetBlockedUsersQuery());

    public async Task<IResult> Mute(ISender sender, string userId)
    {
        await sender.Send(new MuteUserCommand(userId));
        return Results.Ok();
    }

    public async Task<IResult> Unmute(ISender sender, string userId)
    {
        await sender.Send(new UnmuteUserCommand(userId));
        return Results.Ok();
    }
}
