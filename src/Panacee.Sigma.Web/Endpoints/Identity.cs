using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Application.Identity.Commands.AssignRole;
using Panacee.Sigma.Application.Identity.Queries.GetUserRoles;
using Panacee.Sigma.Application.Identity.Commands.CreateRole;
using Panacee.Sigma.Application.Identity.Commands.RemoveRoleFromUser;
using Panacee.Sigma.Application.Identity.Commands.UpdateUserRoles;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Constants;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using System.Linq;

namespace Panacee.Sigma.Web.Endpoints;

public class Identity : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(AssignRole, "assign-role").RequireAuthorization();
        groupBuilder.MapGet(GetCurrentUserRoles, "roles").RequireAuthorization();
        groupBuilder.MapGet(GetUserRoles, "{userId}/roles").RequireAuthorization();
        groupBuilder.MapPost(CreateRole, "roles").RequireAuthorization();
        groupBuilder.MapPost(CreateRoleApi, "create-role").RequireAuthorization();
        groupBuilder.MapDelete(RemoveRoleFromUser, "user-roles").RequireAuthorization();
        groupBuilder.MapPut(UpdateUserRoles, "user-roles").RequireAuthorization();
        groupBuilder.MapPut(UpdateCurrentUserRoleForTesting, "self-role").RequireAuthorization();
    }

    [EndpointName(nameof(RemoveRoleFromUser))]
    [EndpointSummary("Remove a role from a user")]
    public async Task<IResult> RemoveRoleFromUser(ISender sender, [FromBody] RemoveRoleFromUserCommand command)
    {
        var result = await sender.Send(command);
        return result.Succeeded ? TypedResults.Ok() : TypedResults.BadRequest(result.Errors);
    }

    [EndpointName(nameof(UpdateUserRoles))]
    [EndpointSummary("Update roles for a user")]
    [EndpointDescription("Replaces all existing roles for a user with the provided list of roles.")]
    public async Task<IResult> UpdateUserRoles(ISender sender, [FromBody] UpdateUserRolesCommand command)
    {
        var result = await sender.Send(command);
        return result.Succeeded ? TypedResults.Ok() : TypedResults.BadRequest(result.Errors);
    }

    [EndpointName(nameof(GetCurrentUserRoles))]
    [EndpointSummary("Get roles for the current user")]
    [EndpointDescription("Returns a list of roles assigned to the currently authenticated user.")]
    public async Task<IList<string>> GetCurrentUserRoles(ISender sender, IUser user)
    {
        return await sender.Send(new GetUserRolesQuery { UserId = user.Id ?? string.Empty });
    }

    [EndpointName(nameof(CreateRole))]
    [EndpointSummary("Create a new identity role")]
    [EndpointDescription("Creates a new role in the identity system. Requires Administrator role.")]
    public async Task<IResult> CreateRole(ISender sender, [FromBody] CreateRoleCommand command)
    {
        var result = await sender.Send(command);
        return result.Succeeded ? TypedResults.Ok() : TypedResults.BadRequest(result.Errors);
    }

    public sealed class CreateRoleApiRequest
    {
        public string RoleName { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
    }

    [EndpointName(nameof(CreateRoleApi))]
    [EndpointSummary("Create role API")]
    [EndpointDescription("Creates a role using either `roleName` or `role` in the request body. Requires Administrator role.")]
    public async Task<IResult> CreateRoleApi(ISender sender, [FromBody] CreateRoleApiRequest request)
    {
        var roleName = string.IsNullOrWhiteSpace(request.RoleName) ? request.Role : request.RoleName;
        if (string.IsNullOrWhiteSpace(roleName))
        {
            return TypedResults.BadRequest(new { message = "Role name is required." });
        }

        var result = await sender.Send(new CreateRoleCommand { RoleName = roleName.Trim() });
        return result.Succeeded
            ? TypedResults.Ok(new { role = roleName.Trim() })
            : TypedResults.BadRequest(result.Errors);
    }

    [EndpointName(nameof(GetUserRoles))]
    [EndpointSummary("Get roles for a user")]
    [EndpointDescription("Returns a list of roles assigned to the specified user.")]
    public async Task<IList<string>> GetUserRoles(ISender sender, string userId)
    {

        return await sender.Send(new GetUserRolesQuery { UserId = userId });
    }

    [EndpointName(nameof(AssignRole))]
    [EndpointSummary("Assign a role to a user")]
    [EndpointDescription("Assigns a specific role to the specified user. Requires Administrator role.")]
    public async Task<IResult> AssignRole(ISender sender, [FromBody] AssignRoleCommand command)
    {
        var result = await sender.Send(command);
        return result.Succeeded ? TypedResults.Ok() : TypedResults.BadRequest(result.Errors);
    }

    public sealed class UpdateSelfRoleRequest
    {
        public string RoleName { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
    }

    [EndpointName(nameof(UpdateCurrentUserRoleForTesting))]
    [EndpointSummary("Update current user role for testing")]
    [EndpointDescription("Testing helper endpoint to switch current user role between SigmaGeneral, SigmaGold, and SigmaEnterprise.")]
    public async Task<IResult> UpdateCurrentUserRoleForTesting(
        [FromBody] UpdateSelfRoleRequest request,
        IUser user,
        IIdentityService identityService)
    {
        if (string.IsNullOrWhiteSpace(user.Id))
        {
            return TypedResults.Unauthorized();
        }

        var requestedRole = string.IsNullOrWhiteSpace(request.RoleName) ? request.Role : request.RoleName;
        var allowed = new[] { Roles.SigmaGeneral, Roles.SigmaGold, Roles.SigmaEnterprise };
        var normalizedRequestedRole = allowed.FirstOrDefault(x =>
            string.Equals(x, requestedRole, StringComparison.OrdinalIgnoreCase));

        if (normalizedRequestedRole is null)
        {
            return TypedResults.BadRequest(new { message = "Invalid role. Allowed values: SigmaGeneral, SigmaGold, SigmaEnterprise." });
        }

        var updateResult = await identityService.UpdateUserRolesAsync(user.Id, new[] { normalizedRequestedRole });
        return updateResult.Succeeded ? TypedResults.Ok(new { role = normalizedRequestedRole }) : TypedResults.BadRequest(updateResult.Errors);
    }
}
