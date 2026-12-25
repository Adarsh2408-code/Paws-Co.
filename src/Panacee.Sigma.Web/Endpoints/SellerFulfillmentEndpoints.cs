using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Domain.Services;

namespace Panacee.Sigma.Web.Endpoints;

public class SellerFulfillmentEndpoints : EndpointGroupBase
{
    public override string GroupName => "seller/suborders";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(ListSubOrders, "");
        groupBuilder.MapPost(ConfirmSubOrder, "{id:int}/confirm");
        groupBuilder.MapPost(PackSubOrder, "{id:int}/pack");
        groupBuilder.MapPost(ShipSubOrder, "{id:int}/ship");
    }

    public async Task<Results<Ok<List<SubOrderDto>>, ForbidHttpResult>> ListSubOrders(
        SubOrderStatus? status,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await context.SellerProfiles.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var query = context.SubOrders
            .AsNoTracking()
            .Where(s => s.SellerProfileId == seller.Id);

        if (status.HasValue)
            query = query.Where(s => s.Status == status.Value);

        var list = await query
            .OrderByDescending(s => s.Id)
            .Select(s => new SubOrderDto(s.Id, s.OrderId, s.SellerProfileId, s.Status.ToString(), s.SubtotalPaise, s.TrackingNumber, s.CourierName, s.ShippedAt, s.DeliveredAt))
            .ToListAsync(ct);

        return TypedResults.Ok(list);
    }

    public Task<Results<Ok<SubOrderDto>, NotFound, ForbidHttpResult, Conflict<string>>> ConfirmSubOrder(
        int id, IApplicationDbContext context, IUser currentUser, CancellationToken ct) =>
        TransitionAsync(id, SubOrderStatus.Confirmed, context, currentUser, "Confirmed by seller", null, null, ct);

    public Task<Results<Ok<SubOrderDto>, NotFound, ForbidHttpResult, Conflict<string>>> PackSubOrder(
        int id, IApplicationDbContext context, IUser currentUser, CancellationToken ct) =>
        TransitionAsync(id, SubOrderStatus.Packed, context, currentUser, "Packed by seller", null, null, ct);

    public async Task<Results<Ok<SubOrderDto>, NotFound, ForbidHttpResult, Conflict<string>>> ShipSubOrder(
        int id,
        ShipSubOrderRequest? request,
        IShippingProvider shippingProvider,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await context.SellerProfiles.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var subOrder = await context.SubOrders.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (subOrder is null)
            return TypedResults.NotFound();
        if (subOrder.SellerProfileId != seller.Id)
            return TypedResults.Forbid();
        if (!SubOrderStateMachine.CanTransition(subOrder.Status, SubOrderStatus.Shipped))
            return TypedResults.Conflict($"Cannot transition from {subOrder.Status} to Shipped.");

        string awb;
        string courier;
        if (!string.IsNullOrWhiteSpace(request?.Awb))
        {
            awb = request.Awb.Trim();
            courier = request.CourierName?.Trim() ?? "Manual";
        }
        else
        {
            var shipment = await shippingProvider.CreateShipmentAsync(subOrder, ct);
            awb = shipment.Awb;
            courier = shipment.CourierName;
        }

        return await TransitionAsync(id, SubOrderStatus.Shipped, context, currentUser, $"Shipped via {courier} ({awb})", awb, courier, ct);
    }

    private static async Task<Results<Ok<SubOrderDto>, NotFound, ForbidHttpResult, Conflict<string>>> TransitionAsync(
        int id,
        SubOrderStatus target,
        IApplicationDbContext context,
        IUser currentUser,
        string note,
        string? awb,
        string? courier,
        CancellationToken ct)
    {
        var seller = await context.SellerProfiles.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var subOrder = await context.SubOrders.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (subOrder is null)
            return TypedResults.NotFound();
        if (subOrder.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        if (!SubOrderStateMachine.CanTransition(subOrder.Status, target))
            return TypedResults.Conflict($"Invalid transition from {subOrder.Status} to {target}.");

        var from = subOrder.Status;
        subOrder.Status = target;
        if (awb is not null) subOrder.TrackingNumber = awb;
        if (courier is not null) subOrder.CourierName = courier;
        if (target == SubOrderStatus.Shipped) subOrder.ShippedAt = DateTimeOffset.UtcNow;

        context.SubOrderStatusHistories.Add(new SubOrderStatusHistory
        {
            SubOrderId = subOrder.Id,
            FromStatus = from,
            ToStatus = target,
            ChangedByUserId = currentUser.Id,
            Note = note
        });

        context.OutboxEvents.Add(new OutboxEvent
        {
            EventType = $"SubOrder.{target}",
            PayloadJson = $"{{\"subOrderId\":{subOrder.Id},\"from\":\"{from}\",\"to\":\"{target}\"}}"
        });

        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new SubOrderDto(
            subOrder.Id, subOrder.OrderId, subOrder.SellerProfileId, subOrder.Status.ToString(),
            subOrder.SubtotalPaise, subOrder.TrackingNumber, subOrder.CourierName, subOrder.ShippedAt, subOrder.DeliveredAt));
    }
}

public record ShipSubOrderRequest(string? Awb = null, string? CourierName = null);
public record SubOrderDto(
    int Id, int OrderId, int SellerProfileId, string Status, long SubtotalPaise,
    string? Awb, string? CourierName, DateTimeOffset? ShippedAt, DateTimeOffset? DeliveredAt);
