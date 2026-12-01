using Panacee.Sigma.Application.CompanyDetails.Commands.CreateCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Commands.DeleteCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Commands.PatchCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Queries.GetCurrentCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Queries.GetCompanyDetailByUserId;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Panacee.Sigma.Web.Endpoints;

public class CompanyDetails : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetCurrentCompanyDetail, "me").RequireAuthorization();
        groupBuilder.MapGet(GetCompanyDetailByUserId, "{userId}").RequireAuthorization();

        groupBuilder.MapPost(CreateCompanyDetail, "me").RequireAuthorization();
        groupBuilder.MapPatch(PatchCompanyDetail, "me").RequireAuthorization();
        groupBuilder.MapDelete(DeleteCompanyDetail, "me").RequireAuthorization();
    }

    [EndpointName(nameof(GetCurrentCompanyDetail))]
    [EndpointSummary("Get Current Company Detail")]
    [EndpointDescription("Retrieves the company detail record for the currently authenticated user.")]
    public async Task<Results<Ok<CompanyDetailDto>, NotFound>> GetCurrentCompanyDetail(ISender sender)
    {
        var query = new GetCurrentCompanyDetailQuery();
        var result = await sender.Send(query);

        if (result is null)
            return TypedResults.NotFound();

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(GetCompanyDetailByUserId))]
    [EndpointSummary("Get Company Detail by User ID")]
    [EndpointDescription("Retrieves a company detail record by the owner's Identity User ID.")]
    public async Task<Results<Ok<CompanyDetailDto>, NotFound>> GetCompanyDetailByUserId(ISender sender, string userId)
    {
        var query = new GetCompanyDetailByUserIdQuery(userId);
        var result = await sender.Send(query);

        if (result is null)
            return TypedResults.NotFound();

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(CreateCompanyDetail))]
    [EndpointSummary("Create a new Company Detail")]
    [EndpointDescription("Creates a new company detail record for the authenticated user and returns its ID.")]
    public async Task<Created<int>> CreateCompanyDetail(ISender sender, CreateCompanyDetailCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/{nameof(CompanyDetails)}/{id}", id);
    }

    [EndpointName(nameof(PatchCompanyDetail))]
    [EndpointSummary("Patch Company Detail")]
    [EndpointDescription("Partially updates the company detail for the currently authenticated user.")]
    public async Task<NoContent> PatchCompanyDetail(ISender sender, PatchCompanyDetailCommand command)
    {
        await sender.Send(command);
        return TypedResults.NoContent();
    }

    [EndpointName(nameof(DeleteCompanyDetail))]
    [EndpointSummary("Delete Company Detail")]
    [EndpointDescription("Deletes the company detail record for the currently authenticated user.")]
    public async Task<NoContent> DeleteCompanyDetail(ISender sender)
    {
        await sender.Send(new DeleteCompanyDetailCommand());
        return TypedResults.NoContent();
    }
}
