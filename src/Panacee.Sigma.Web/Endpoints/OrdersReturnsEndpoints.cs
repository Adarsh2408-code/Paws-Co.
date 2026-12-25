using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Constants;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Domain.Services;

namespace Panacee.Sigma.Web.Endpoints;

public class OrdersCancelEndpoints : EndpointGroupBase
{
    public override string GroupName => "orders";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapPost(CancelOrder, "{id:int}/cancel");
    }

    public async Task<Results<Ok<string>, NotFound, ForbidHttpResult, Conflict<string>>> CancelOrder(
        int id,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var order = await context.Orders
            .Include(o => o.SubOrders)
            .ThenInclude(s => s.Items)
            .FirstOrDefaultAsync(o => o.Id == id, ct);

        if (order is null)
            return TypedResults.NotFound();
        if (order.BuyerUserId != currentUser.Id)
            return TypedResults.Forbid();

        foreach (var sub in order.SubOrders)
        {
            if (!SubOrderStateMachine.CanTransition(sub.Status, SubOrderStatus.Cancelled))
                return TypedResults.Conflict($"SubOrder {sub.Id} in status {sub.Status} cannot be cancelled.");
        }

        var isPaid = order.PaymentStatus is PaymentStatus.Captured or PaymentStatus.Authorized;

        foreach (var sub in order.SubOrders)
        {
            var from = sub.Status;
            sub.Status = SubOrderStatus.Cancelled;

            // Restore stock
            foreach (var item in sub.Items)
            {
                var variant = await context.ProductVariants.FirstOrDefaultAsync(v => v.Id == item.ProductVariantId, ct);
                if (variant is not null)
                    variant.StockQuantity += item.Quantity;
            }

            if (isPaid && sub.SubtotalPaise > 0)
            {
                sub.RefundedPaise += sub.SubtotalPaise;
                var txGroupId = Guid.NewGuid();
                context.LedgerEntries.Add(new LedgerEntry
                {
                    TransactionGroupId = txGroupId,
                    EntryType = LedgerEntryType.RefundDebit,
                    AccountType = LedgerAccountType.SellerPayable,
                    Direction = LedgerDirection.Debit,
                    AmountPaise = sub.SubtotalPaise,
                    OrderId = order.Id,
                    SubOrderId = sub.Id,
                    Description = "Prepaid order cancellation refund debit"
                });
                context.LedgerEntries.Add(new LedgerEntry
                {
                    TransactionGroupId = txGroupId,
                    EntryType = LedgerEntryType.Refund,
                    AccountType = LedgerAccountType.Cash,
                    Direction = LedgerDirection.Credit,
                    AmountPaise = sub.SubtotalPaise,
                    OrderId = order.Id,
                    SubOrderId = sub.Id,
                    Description = "Prepaid order cancellation refund clearing credit"
                });
            }

            context.SubOrderStatusHistories.Add(new SubOrderStatusHistory
            {
                SubOrderId = sub.Id,
                FromStatus = from,
                ToStatus = SubOrderStatus.Cancelled,
                ChangedByUserId = currentUser.Id,
                Note = "Cancelled by buyer"
            });
            context.OutboxEvents.Add(new OutboxEvent
            {
                EventType = "SubOrder.Cancelled",
                PayloadJson = $"{{\"subOrderId\":{sub.Id}}}"
            });
        }

        await context.SaveChangesAsync(ct);
        return TypedResults.Ok("Order cancelled.");
    }
}

public class SubOrderReturnsEndpoints : EndpointGroupBase
{
    public override string GroupName => "suborders";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapPost(RequestReturn, "{id:int}/returns");
    }

    public async Task<Results<Created<ReturnRequestDto>, NotFound, ForbidHttpResult, Conflict<string>, BadRequest<string>>> RequestReturn(
        int id,
        CreateReturnRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var sub = await context.SubOrders
            .Include(s => s.Order)
            .Include(s => s.Items)
                .ThenInclude(i => i.Product)
                    .ThenInclude(p => p.Category)
            .FirstOrDefaultAsync(s => s.Id == id, ct);

        if (sub is null)
            return TypedResults.NotFound();
        if (sub.Order.BuyerUserId != currentUser.Id)
            return TypedResults.Forbid();
        if (!SubOrderStateMachine.CanTransition(sub.Status, SubOrderStatus.ReturnRequested))
            return TypedResults.Conflict($"SubOrder in status {sub.Status} is not eligible for return.");

        // Enforce category return window
        var minWindowDays = sub.Items.Any()
            ? sub.Items.Min(i => i.Product.Category.ReturnWindowDays)
            : 7;

        if (minWindowDays <= 0)
            return TypedResults.BadRequest("Consumable/non-returnable items cannot be returned.");

        if (!sub.DeliveredAt.HasValue || DateTimeOffset.UtcNow > sub.DeliveredAt.Value.AddDays(minWindowDays))
            return TypedResults.BadRequest($"Return window of {minWindowDays} days has expired.");

        var from = sub.Status;
        sub.Status = SubOrderStatus.ReturnRequested;

        var returnReq = new ReturnRequest
        {
            SubOrderId = sub.Id,
            BuyerUserId = currentUser.Id!,
            Reason = request.Reason.Trim(),
            Description = request.Reason.Trim(),
            Status = ReturnRequestStatus.Requested,
            RefundAmountPaise = sub.SubtotalPaise
        };

        context.ReturnRequests.Add(returnReq);
        context.SubOrderStatusHistories.Add(new SubOrderStatusHistory
        {
            SubOrderId = sub.Id,
            FromStatus = from,
            ToStatus = SubOrderStatus.ReturnRequested,
            ChangedByUserId = currentUser.Id,
            Note = request.Reason.Trim()
        });
        context.OutboxEvents.Add(new OutboxEvent
        {
            EventType = "SubOrder.ReturnRequested",
            PayloadJson = $"{{\"subOrderId\":{sub.Id}}}"
        });

        await context.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/suborders/{sub.Id}/returns/{returnReq.Id}",
            new ReturnRequestDto(returnReq.Id, returnReq.SubOrderId, returnReq.Status.ToString(), returnReq.Reason, returnReq.RefundAmountPaise));
    }
}

public class AdminReturnsEndpoints : EndpointGroupBase
{
    public override string GroupName => "admin/returns";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization(Policies.OrderRefund);
        groupBuilder.MapPost(ReviewReturn, "{id:int}/review");
    }

    public async Task<Results<Ok<ReturnRequestDto>, NotFound, BadRequest<string>>> ReviewReturn(
        int id,
        ReviewReturnRequest request,
        IPaymentGateway paymentGateway,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var req = await context.ReturnRequests
            .Include(r => r.SubOrder)
                .ThenInclude(s => s.Order)
                    .ThenInclude(o => o.Payments)
            .FirstOrDefaultAsync(r => r.Id == id, ct);

        if (req is null)
            return TypedResults.NotFound();

        var action = request.Action?.Trim().ToLowerInvariant();
        if (action == "reject")
        {
            req.Status = ReturnRequestStatus.Rejected;
            req.SubOrder.Status = SubOrderStatus.Delivered;
            req.AdminNotes = request.Note;
            req.ResolvedAt = DateTimeOffset.UtcNow;
        }
        else if (action == "approve")
        {
            var paymentRef = req.SubOrder.Order.Payments
                .OrderByDescending(p => p.Id)
                .Select(p => p.ExternalPaymentId ?? p.ExternalOrderId)
                .FirstOrDefault() ?? "dev";

            var refund = await paymentGateway.RefundAsync(paymentRef, req.RefundAmountPaise, req.Reason, ct);
            if (!refund.Succeeded)
                return TypedResults.BadRequest($"Refund failed: {refund.Error}");

            req.Status = ReturnRequestStatus.Refunded;
            req.SubOrder.Status = SubOrderStatus.Refunded;
            req.SubOrder.RefundedPaise += req.RefundAmountPaise;
            req.AdminNotes = request.Note;
            req.ResolvedAt = DateTimeOffset.UtcNow;

            if (req.RefundAmountPaise > 0)
            {
                var txGroupId = Guid.NewGuid();
                // Balanced reversing ledger entries
                context.LedgerEntries.Add(new LedgerEntry
                {
                    TransactionGroupId = txGroupId,
                    EntryType = LedgerEntryType.RefundDebit,
                    AccountType = LedgerAccountType.SellerPayable,
                    Direction = LedgerDirection.Debit,
                    AmountPaise = req.RefundAmountPaise,
                    OrderId = req.SubOrder.OrderId,
                    SubOrderId = req.SubOrder.Id,
                    Description = $"Approved return refund debit ({refund.RefundRef})"
                });
                context.LedgerEntries.Add(new LedgerEntry
                {
                    TransactionGroupId = txGroupId,
                    EntryType = LedgerEntryType.Refund,
                    AccountType = LedgerAccountType.Cash,
                    Direction = LedgerDirection.Credit,
                    AmountPaise = req.RefundAmountPaise,
                    OrderId = req.SubOrder.OrderId,
                    SubOrderId = req.SubOrder.Id,
                    Description = $"Approved return refund clearing credit ({refund.RefundRef})"
                });
            }
        }
        else
        {
            return TypedResults.BadRequest("Action must be 'approve' or 'reject'.");
        }

        context.AuditLogs.Add(new AuditLog
        {
            ActorUserId = currentUser.Id,
            Action = $"Return.{action}",
            EntityType = nameof(ReturnRequest),
            EntityId = req.Id.ToString(),
            Level = AuditLogLevel.Info,
            Source = "AdminReturnsEndpoints"
        });

        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new ReturnRequestDto(req.Id, req.SubOrderId, req.Status.ToString(), req.Reason, req.RefundAmountPaise));
    }
}

public record CreateReturnRequest(string Reason);
public record ReviewReturnRequest(string Action, string? Note = null);
public record ReturnRequestDto(int Id, int SubOrderId, string Status, string Reason, long RefundAmountPaise);
