using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Constants;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Services.Settlements;

namespace Panacee.Sigma.Web.Endpoints;

public class SellerSettlementsEndpoints : EndpointGroupBase
{
    public override string GroupName => "seller/settlements";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(ListMySettlements, "");
    }

    public async Task<Results<Ok<List<SettlementDto>>, ForbidHttpResult>> ListMySettlements(
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await context.SellerProfiles.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var items = await context.Settlements
            .AsNoTracking()
            .Where(s => s.SellerProfileId == seller.Id)
            .OrderByDescending(s => s.Id)
            .Select(s => new SettlementDto(
                s.Id, s.SellerProfileId, s.GrossSalesPaise, s.CommissionPaise, s.FeesPaise,
                s.RefundsPaise, s.NetPayoutPaise, s.Status.ToString(), s.PayoutReference, s.PaidAt))
            .ToListAsync(ct);

        return TypedResults.Ok(items);
    }
}

public class AdminSettlementsEndpoints : EndpointGroupBase
{
    public override string GroupName => "admin/settlements";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization(Policies.SettlementRun);
        groupBuilder.MapPost(GenerateDrafts, "generate");
        groupBuilder.MapPost(MarkPaid, "{id:int}/mark-paid");
    }

    public async Task<Ok<List<SettlementDto>>> GenerateDrafts(
        SettlementCalculationService service,
        CancellationToken ct)
    {
        var end = DateTimeOffset.UtcNow;
        var start = end.AddDays(-7);
        var created = await service.GenerateWeeklyDraftsAsync(start, end, 7, ct);
        return TypedResults.Ok(created.Select(s => new SettlementDto(
            s.Id, s.SellerProfileId, s.GrossSalesPaise, s.CommissionPaise, s.FeesPaise,
            s.RefundsPaise, s.NetPayoutPaise, s.Status.ToString(), s.PayoutReference, s.PaidAt)).ToList());
    }

    public async Task<Results<Ok<SettlementDto>, NotFound>> MarkPaid(
        int id,
        MarkSettlementPaidRequest request,
        SettlementCalculationService service,
        CancellationToken ct)
    {
        try
        {
            var s = await service.MarkPaidAsync(id, request.PayoutReference, ct);
            return TypedResults.Ok(new SettlementDto(
                s.Id, s.SellerProfileId, s.GrossSalesPaise, s.CommissionPaise, s.FeesPaise,
                s.RefundsPaise, s.NetPayoutPaise, s.Status.ToString(), s.PayoutReference, s.PaidAt));
        }
        catch (KeyNotFoundException)
        {
            return TypedResults.NotFound();
        }
    }
}

public record MarkSettlementPaidRequest(string PayoutReference);
public record SettlementDto(
    int Id, int SellerProfileId, long GrossSalesPaise, long CommissionPaise, long FeesPaise,
    long RefundsPaise, long NetPayoutPaise, string Status, string? PayoutReference, DateTimeOffset? PaidAt);
