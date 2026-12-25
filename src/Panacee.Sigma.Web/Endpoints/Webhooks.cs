using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class Webhooks : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(HandleRazorpayWebhook, "razorpay").AllowAnonymous();
    }

    public async Task<IResult> HandleRazorpayWebhook(
        HttpContext httpContext,
        IPaymentGateway paymentGateway,
        IApplicationDbContext db,
        CancellationToken ct)
    {
        using var ms = new MemoryStream();
        await httpContext.Request.Body.CopyToAsync(ms, ct);
        var rawBytes = ms.ToArray();

        var signature = httpContext.Request.Headers["X-Razorpay-Signature"].FirstOrDefault();
        if (!paymentGateway.VerifyWebhookSignature(rawBytes, signature))
        {
            return TypedResults.Unauthorized();
        }

        using var doc = JsonDocument.Parse(rawBytes);
        var root = doc.RootElement;
        var eventType = root.TryGetProperty("event", out var evProp) ? evProp.GetString() ?? string.Empty : string.Empty;
        var externalEventId = httpContext.Request.Headers["X-Razorpay-Event-Id"].FirstOrDefault();
        var payloadHash = Convert.ToHexString(SHA256.HashData(rawBytes)).ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(externalEventId))
        {
            externalEventId = payloadHash;
        }

        var existingEvent = await db.WebhookEvents
            .AsNoTracking()
            .FirstOrDefaultAsync(w => w.ExternalEventId == externalEventId, ct);

        if (existingEvent is not null)
        {
            return TypedResults.Ok(new { duplicate = true });
        }

        var webhookEvent = new WebhookEvent
        {
            Provider = "Razorpay",
            ExternalEventId = externalEventId,
            EventType = eventType,
            PayloadHash = payloadHash,
            ProcessingStatus = WebhookProcessingStatus.Received
        };
        db.WebhookEvents.Add(webhookEvent);

        try
        {
            string? gatewayOrderId = null;
            string? gatewayPaymentId = null;

            if (root.TryGetProperty("payload", out var payload) &&
                payload.TryGetProperty("payment", out var paymentObj) &&
                paymentObj.TryGetProperty("entity", out var entity))
            {
                if (entity.TryGetProperty("order_id", out var oid)) gatewayOrderId = oid.GetString();
                if (entity.TryGetProperty("id", out var pid)) gatewayPaymentId = pid.GetString();
            }

            if (!string.IsNullOrWhiteSpace(gatewayOrderId))
            {
                var payment = await db.Payments
                    .Include(p => p.Order)
                        .ThenInclude(o => o.SubOrders)
                            .ThenInclude(so => so.Items)
                    .FirstOrDefaultAsync(p => p.ExternalOrderId == gatewayOrderId, ct);

                if (payment is not null)
                {
                    if (string.Equals(eventType, "payment.captured", StringComparison.OrdinalIgnoreCase))
                    {
                        payment.Status = PaymentStatus.Captured;
                        payment.ExternalPaymentId = gatewayPaymentId;
                        payment.Order.PaymentStatus = PaymentStatus.Captured;

                        var txGroupId = Guid.NewGuid();
                        db.LedgerEntries.Add(new LedgerEntry
                        {
                            TransactionGroupId = txGroupId,
                            EntryType = LedgerEntryType.BuyerPayment,
                            AccountType = LedgerAccountType.Cash,
                            Direction = LedgerDirection.Debit,
                            AmountPaise = payment.Order.TotalPaise,
                            OrderId = payment.OrderId,
                            Description = $"Buyer payment captured for {payment.Order.OrderNumber}"
                        });

                        long credited = 0;
                        foreach (var sub in payment.Order.SubOrders)
                        {
                            var from = sub.Status;
                            sub.Status = SubOrderStatus.Confirmed;
                            sub.StatusHistory.Add(new SubOrderStatusHistory
                            {
                                FromStatus = from,
                                ToStatus = SubOrderStatus.Confirmed,
                                Note = "Payment captured via webhook"
                            });

                            var sellerPayable = Math.Max(0L, sub.SubtotalPaise - sub.CommissionPaise + sub.ShippingPaise);
                            if (sellerPayable > 0)
                            {
                                credited += sellerPayable;
                                db.LedgerEntries.Add(new LedgerEntry
                                {
                                    TransactionGroupId = txGroupId,
                                    EntryType = LedgerEntryType.SellerPayable,
                                    AccountType = LedgerAccountType.SellerPayable,
                                    Direction = LedgerDirection.Credit,
                                    AmountPaise = sellerPayable,
                                    OrderId = payment.OrderId,
                                    SubOrderId = sub.Id,
                                    Description = $"Seller payable for {sub.SubOrderNumber}"
                                });
                            }

                            if (sub.CommissionPaise > 0)
                            {
                                credited += sub.CommissionPaise;
                                db.LedgerEntries.Add(new LedgerEntry
                                {
                                    TransactionGroupId = txGroupId,
                                    EntryType = LedgerEntryType.PlatformCommission,
                                    AccountType = LedgerAccountType.PlatformRevenue,
                                    Direction = LedgerDirection.Credit,
                                    AmountPaise = sub.CommissionPaise,
                                    OrderId = payment.OrderId,
                                    SubOrderId = sub.Id,
                                    Description = $"Platform commission for {sub.SubOrderNumber}"
                                });
                            }
                        }

                        var taxRemainder = payment.Order.TotalPaise - credited;
                        if (taxRemainder > 0)
                        {
                            db.LedgerEntries.Add(new LedgerEntry
                            {
                                TransactionGroupId = txGroupId,
                                EntryType = LedgerEntryType.BuyerPayment,
                                AccountType = LedgerAccountType.TaxLiability,
                                Direction = LedgerDirection.Credit,
                                AmountPaise = taxRemainder,
                                OrderId = payment.OrderId,
                                Description = $"Tax liability for {payment.Order.OrderNumber}"
                            });
                        }

                        db.OutboxEvents.Add(new OutboxEvent
                        {
                            EventType = "PaymentCaptured",
                            PayloadJson = JsonSerializer.Serialize(new { orderId = payment.OrderId, payment.Order.OrderNumber }),
                            Status = OutboxEventStatus.Pending,
                            NextAttemptAt = DateTimeOffset.UtcNow
                        });
                    }
                    else if (string.Equals(eventType, "payment.failed", StringComparison.OrdinalIgnoreCase))
                    {
                        payment.Status = PaymentStatus.Failed;
                        payment.Order.PaymentStatus = PaymentStatus.Failed;

                        var variantIds = payment.Order.SubOrders
                            .SelectMany(so => so.Items)
                            .Select(i => i.ProductVariantId)
                            .Distinct()
                            .ToList();

                        var variants = await db.ProductVariants
                            .Where(v => variantIds.Contains(v.Id))
                            .ToDictionaryAsync(v => v.Id, ct);

                        foreach (var sub in payment.Order.SubOrders)
                        {
                            var from = sub.Status;
                            sub.Status = SubOrderStatus.Cancelled;
                            sub.StatusHistory.Add(new SubOrderStatusHistory
                            {
                                FromStatus = from,
                                ToStatus = SubOrderStatus.Cancelled,
                                Note = "Payment failed via webhook; stock restored"
                            });

                            foreach (var item in sub.Items)
                            {
                                if (variants.TryGetValue(item.ProductVariantId, out var variant))
                                {
                                    variant.StockQuantity += item.Quantity;
                                }
                            }
                        }
                    }
                }
            }

            webhookEvent.ProcessingStatus = WebhookProcessingStatus.Processed;
            webhookEvent.ProcessedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);

            return TypedResults.Ok(new { processed = true });
        }
        catch (Exception ex)
        {
            webhookEvent.ProcessingStatus = WebhookProcessingStatus.Failed;
            webhookEvent.ErrorMessage = ex.Message;
            await db.SaveChangesAsync(ct);
            return TypedResults.Problem(statusCode: 500, title: "Webhook processing failed.");
        }
    }
}
