using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Domain.Services;

namespace Panacee.Sigma.Web.Endpoints;

public class ShippingEndpoints : EndpointGroupBase
{
    public override string GroupName => "shipping";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(CheckPincode, "check-pincode").AllowAnonymous();
    }

    public async Task<Ok<ServiceabilityResult>> CheckPincode(
        string pincode,
        int? weightGrams,
        IShippingProvider shippingProvider,
        CancellationToken ct)
    {
        var result = await shippingProvider.CheckServiceabilityAsync(pincode, weightGrams ?? 1000, ct);
        return TypedResults.Ok(result);
    }
}

public class ShippingWebhookEndpoints : EndpointGroupBase
{
    public override string GroupName => "webhooks/shipping";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(HandleWebhook, "").AllowAnonymous();
    }

    public async Task<Results<Ok<string>, UnauthorizedHttpResult, NotFound, Conflict<string>>> HandleWebhook(
        HttpRequest httpRequest,
        ShippingWebhookPayload payload,
        IConfiguration config,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var secret = config["ShippingWebhook:Secret"];
        if (!string.IsNullOrWhiteSpace(secret))
        {
            var sigHeader = httpRequest.Headers["X-Webhook-Signature"].FirstOrDefault();
            var raw = $"{payload.Awb}:{payload.Status}";
            using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
            var expected = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(raw)));
            if (string.IsNullOrWhiteSpace(sigHeader) ||
                !string.Equals(sigHeader, expected, StringComparison.OrdinalIgnoreCase))
            {
                return TypedResults.Unauthorized();
            }
        }

        var subOrder = await context.SubOrders
            .FirstOrDefaultAsync(s => s.TrackingNumber == payload.Awb, ct);
        if (subOrder is null)
            return TypedResults.NotFound();

        if (string.Equals(payload.Status, "delivered", StringComparison.OrdinalIgnoreCase))
        {
            if (!SubOrderStateMachine.CanTransition(subOrder.Status, SubOrderStatus.Delivered))
                return TypedResults.Conflict($"Cannot transition from {subOrder.Status} to Delivered.");

            var from = subOrder.Status;
            subOrder.Status = SubOrderStatus.Delivered;
            subOrder.DeliveredAt = DateTimeOffset.UtcNow;
            context.SubOrderStatusHistories.Add(new SubOrderStatusHistory
            {
                SubOrderId = subOrder.Id,
                FromStatus = from,
                ToStatus = SubOrderStatus.Delivered,
                Note = "Delivered via shipping webhook"
            });
            context.OutboxEvents.Add(new OutboxEvent
            {
                EventType = "SubOrder.Delivered",
                PayloadJson = $"{{\"subOrderId\":{subOrder.Id},\"awb\":\"{payload.Awb}\"}}"
            });
            await context.SaveChangesAsync(ct);
        }

        return TypedResults.Ok("ok");
    }
}

public record ShippingWebhookPayload(string Awb, string Status);
