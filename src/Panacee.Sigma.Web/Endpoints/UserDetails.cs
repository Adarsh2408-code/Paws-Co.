using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Application.UserDetails.Commands.CreateUserDetail;
using Panacee.Sigma.Application.UserDetails.Commands.DeleteMyAccount;
using Panacee.Sigma.Application.UserDetails.Commands.PatchUserDetail;
using Panacee.Sigma.Application.UserDetails.Queries.GetUserDetails;
using Panacee.Sigma.Application.UserDetails.Queries.GetUserDetailByUserId;
using Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using MediatR;

namespace Panacee.Sigma.Web.Endpoints;

public class UserDetails : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetCurrentUserDetail, "me").RequireAuthorization();
        groupBuilder.MapGet(GetUserDetailByUserId, "{userId}").RequireAuthorization();
        groupBuilder.MapGet(SearchUsers, "search").RequireAuthorization();
        groupBuilder.MapGet(GetAllUserDetails, "all").RequireAuthorization();

        groupBuilder.MapPost(CreateUserDetail, "me").RequireAuthorization();
        groupBuilder.MapPatch(PatchCurrentUserDetail, "me").RequireAuthorization();
        groupBuilder.MapPost(DeleteMyAccount, "me/delete-account").RequireAuthorization();
    }

    [EndpointName(nameof(SearchUsers))]
    [EndpointSummary("Search Users")]
    [EndpointDescription("Searches for users by username or full name.")]
    public async Task<Ok<List<UserDetailDto>>> SearchUsers(
        ISender sender,
        [FromQuery] string query = "",
        [FromQuery] bool includeSeedResults = false)
    {
        var result = await sender.Send(new SearchUsersQuery(query, includeSeedResults));
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetAllUserDetails))]
    [EndpointSummary("Get All User Details")]
    [EndpointDescription("Retrieves all user detail records.")]
    public async Task<Ok<List<UserDetailDto>>> GetAllUserDetails(ISender sender)
    {
        var result = await sender.Send(new GetAllUserDetailsQuery());
        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetCurrentUserDetail))]
    [EndpointSummary("Get Current User Detail")]
    [EndpointDescription("Retrieves the user detail record for the currently authenticated user based on their claims.")]
    public async Task<Results<Ok<Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail.UserDetailDto>, NotFound>> GetCurrentUserDetail(ISender sender)
    {
        var query = new GetCurrentUserDetailQuery();
        var result = await sender.Send(query);

        if (result is null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(result);
    }


    [EndpointName(nameof(GetUserDetailByUserId))]
    [EndpointSummary("Get a User Detail by User ID")]
    [EndpointDescription("Retrieves a specific user detail record by its Identity User ID (string).")]
    public async Task<Results<Ok<UserDetailDto>, NotFound>> GetUserDetailByUserId(ISender sender, string userId)
    {
        var query = new GetUserDetailByUserIdQuery(userId);
        var result = await sender.Send(query);

        if (result is null)
        {
            return TypedResults.NotFound();
        }

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(CreateUserDetail))]
    [EndpointSummary("Create a new User Detail")]
    [EndpointDescription("Creates a new user detail record and returns the created record.")]
    public async Task<Created<UserDetailDto>> CreateUserDetail(ISender sender, CreateUserDetailCommand command)
    {
        var result = await sender.Send(command);

        return TypedResults.Created($"/{nameof(UserDetails)}/{result.Id}", result);
    }

    [EndpointName(nameof(PatchCurrentUserDetail))]
    [EndpointSummary("Patch current user detail")]
    [EndpointDescription("Partially updates the authenticated user's profile.")]
    public async Task<NoContent> PatchCurrentUserDetail(ISender sender, PatchUserDetailCommand command)
    {
        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(DeleteMyAccount))]
    [EndpointSummary("Delete my account")]
    [EndpointDescription("Permanently deletes the authenticated user, profile data, and owned content after password confirmation.")]
    public async Task<Results<NoContent, BadRequest<ApiResponse<object>>>> DeleteMyAccount(ISender sender, [FromBody] DeleteMyAccountRequest? body)
    {
        if (body is null || string.IsNullOrWhiteSpace(body.CurrentPassword))
        {
            return TypedResults.BadRequest(ApiResponse<object>.Fail("VALIDATION_ERROR", "currentPassword is required."));
        }

        await sender.Send(new DeleteMyAccountCommand(body.CurrentPassword.Trim()));
        return TypedResults.NoContent();
    }
}

public record DeleteMyAccountRequest(string CurrentPassword);
