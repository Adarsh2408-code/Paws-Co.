using Panacee.Sigma.Application.CompanyMembers;
using Panacee.Sigma.Application.CompanyMembers.Commands;
using Panacee.Sigma.Application.CompanyMembers.Queries;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Panacee.Sigma.Web.Endpoints;

public class CompanyMembers : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetEmploymentByUser, "user/{userId}").RequireAuthorization();
        groupBuilder.MapGet(GetPublicCompanyTeam, "{companyDetailId:int}/public-team").RequireAuthorization();
        groupBuilder.MapGet(GetCompanyMembers, "{companyDetailId}").RequireAuthorization();
        groupBuilder.MapPost(AssignMember, "{companyDetailId}").RequireAuthorization();
        groupBuilder.MapDelete(RemoveMember, "{companyDetailId}/user/{userId}").RequireAuthorization();
    }

    public async Task<List<UserEmploymentDto>> GetEmploymentByUser(ISender sender, string userId)
    {
        return await sender.Send(new GetEmploymentByUserQuery(userId));
    }

    public async Task<List<CompanyTeamMemberPublicDto>> GetPublicCompanyTeam(ISender sender, int companyDetailId)
    {
        return await sender.Send(new GetPublicCompanyTeamQuery(companyDetailId));
    }

    public async Task<List<CompanyMemberDto>> GetCompanyMembers(ISender sender, int companyDetailId)
    {
        return await sender.Send(new GetCompanyMembersQuery(companyDetailId));
    }

    public async Task<Ok<CompanyMemberDto>> AssignMember(ISender sender, int companyDetailId, AssignCompanyMemberRequest request)
    {
        var dto = await sender.Send(new AssignCompanyMemberCommand(companyDetailId, request.UserId, request.Role, request.Title));
        return TypedResults.Ok(dto);
    }

    public async Task<NoContent> RemoveMember(ISender sender, int companyDetailId, string userId)
    {
        await sender.Send(new RemoveCompanyMemberCommand(companyDetailId, userId));
        return TypedResults.NoContent();
    }
}

public record AssignCompanyMemberRequest(string UserId, string Role, string? Title);
