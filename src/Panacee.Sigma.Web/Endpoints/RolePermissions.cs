using Panacee.Sigma.Application.RolePermissions;
using Panacee.Sigma.Application.RolePermissions.Commands.DeleteRolePermission;
using Panacee.Sigma.Application.RolePermissions.Commands.UpsertRolePermission;
using Panacee.Sigma.Application.RolePermissions.Queries.GetRolePermissions;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class RolePermissions : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetRolePermissionsEndpoint, "").RequireAuthorization();
        groupBuilder.MapPut(UpsertRolePermissionEndpoint, "").RequireAuthorization();
        groupBuilder.MapDelete(DeleteRolePermissionEndpoint, "{id:int}").RequireAuthorization();
    }

    [EndpointName(nameof(GetRolePermissionsEndpoint))]
    public async Task<Ok<List<RolePermissionDto>>> GetRolePermissionsEndpoint(
        ISender sender,
        [FromQuery] string? roleName)
    {
        var result = await sender.Send(new GetRolePermissionsQuery
        {
            RoleName = roleName
        });

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(UpsertRolePermissionEndpoint))]
    public async Task<Ok<int>> UpsertRolePermissionEndpoint(ISender sender, [FromBody] UpsertRolePermissionCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Ok(id);
    }

    [EndpointName(nameof(DeleteRolePermissionEndpoint))]
    public async Task<NoContent> DeleteRolePermissionEndpoint(ISender sender, [FromRoute] int id)
    {
        await sender.Send(new DeleteRolePermissionCommand(id));
        return TypedResults.NoContent();
    }
}
