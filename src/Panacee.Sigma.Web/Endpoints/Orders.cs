using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Infrastructure.Data;

namespace Panacee.Sigma.Web.Endpoints;

public sealed record CheckoutRequest(
    int AddressId,
    PaymentMethod PaymentMethod,
    string? CouponCode = null);

public class Orders : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapPost(Checkout, "checkout");
        groupBuilder.MapGet(GetMyOrders);
        groupBuilder.MapGet(GetOrderById, "{id:int}");
    }

    public async Task<IResult> Checkout(
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
        [FromBody] CheckoutRequest request,
        IApplicationDbContext db,
        ApplicationDbContext efDb,
        IPaymentGateway paymentGateway,
        IConfiguration configuration,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();
        if (string.IsNullOrWhiteSpace(idempotencyKey))
        {
            return TypedResults.Problem(statusCode: 400, title: "Missing Idempotency-Key header.");
        }

        var normalizedKey = idempotencyKey.Trim();
        var existingOrder = await db.Orders
            .AsNoTracking()
            .Include(o => o.SubOrders)
                .ThenInclude(so => so.Items)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.IdempotencyKey == normalizedKey && o.BuyerUserId == user.Id, ct);

        if (existingOrder is not null)
        {
            return TypedResults.Ok(existingOrder);
        }

        var address = await db.UserAddresses
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == request.AddressId && a.UserId == user.Id, ct);

        if (address is null)
        {
            return TypedResults.Problem(statusCode: 400, title: "Shipping address not found.");
        }

        var codCapPaise = configuration.GetValue<long?>("Payments:CodCapPaise") ?? 300000L;

        await using var transaction = await efDb.Database.BeginTransactionAsync(ct);

        var cart = await db.Carts
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.SellerProfile)
            .FirstOrDefaultAsync(c => c.UserId == user.Id, ct);

        if (cart is null || cart.Items.Count == 0)
        {
            return TypedResults.Problem(statusCode: 400, title: "Cart is empty.");
        }

        foreach (var item in cart.Items)
        {
            if (!item.ProductVariant.IsActive || item.Quantity <= 0 || item.ProductVariant.StockQuantity < item.Quantity)
            {
                return TypedResults.Conflict(new
                {
                    title = "Insufficient stock",
                    variantId = item.ProductVariantId,
                    available = item.ProductVariant.StockQuantity
                });
            }
        }

        // Compute cart totals in integer paise
        long orderSubtotalPaise = 0;
        long orderTaxPaise = 0;

        var sellerGroups = cart.Items
            .GroupBy(i => i.ProductVariant.Product.SellerProfile)
            .ToList();

        var groupSubtotals = new Dictionary<int, long>();
        var groupTaxes = new Dictionary<int, long>();

        foreach (var group in sellerGroups)
        {
            long sub = 0;
            long tax = 0;
            foreach (var item in group)
            {
                var lineSub = item.ProductVariant.PricePaise * item.Quantity;
                var lineTax = (lineSub * item.ProductVariant.GstRateBps) / 10000L;
                sub += lineSub;
                tax += lineTax;
            }
            groupSubtotals[group.Key.Id] = sub;
            groupTaxes[group.Key.Id] = tax;
            orderSubtotalPaise += sub;
            orderTaxPaise += tax;
        }

        // Validate optional coupon
        long orderDiscountPaise = 0;
        Coupon? coupon = null;
        if (!string.IsNullOrWhiteSpace(request.CouponCode))
        {
            var now = DateTimeOffset.UtcNow;
            var code = request.CouponCode.Trim().ToUpperInvariant();
            coupon = await db.Coupons.FirstOrDefaultAsync(c => c.Code == code && c.IsActive, ct);
            if (coupon is null ||
                coupon.ValidFrom > now ||
                coupon.ValidTo < now ||
                (coupon.UsageLimit.HasValue && coupon.UsedCount >= coupon.UsageLimit.Value) ||
                orderSubtotalPaise < coupon.MinOrderPaise)
            {
                return TypedResults.Problem(statusCode: 400, title: "Invalid or expired coupon.");
            }

            orderDiscountPaise = coupon.DiscountType == CouponDiscountType.FlatPaise
                ? coupon.Value
                : (orderSubtotalPaise * coupon.Value) / 10000L;

            if (coupon.MaxDiscountPaise.HasValue && orderDiscountPaise > coupon.MaxDiscountPaise.Value)
            {
                orderDiscountPaise = coupon.MaxDiscountPaise.Value;
            }

            if (orderDiscountPaise > orderSubtotalPaise)
            {
                orderDiscountPaise = orderSubtotalPaise;
            }

            coupon.UsedCount += 1;
        }

        long orderShippingPaise = orderSubtotalPaise >= 99900L ? 0L : 4900L;
        long orderTotalPaise = orderSubtotalPaise - orderDiscountPaise + orderShippingPaise + orderTaxPaise;

        if (request.PaymentMethod == PaymentMethod.Cod && orderTotalPaise > codCapPaise)
        {
            return TypedResults.Problem(
                statusCode: 400,
                title: "COD limit exceeded",
                detail: $"Cash on Delivery is capped at {codCapPaise} paise.");
        }

        // Deduct stock atomically using RowVersion concurrency token
        foreach (var item in cart.Items)
        {
            item.ProductVariant.StockQuantity -= item.Quantity;
        }

        var orderNumber = $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
        var order = new Order
        {
            OrderNumber = orderNumber,
            BuyerUserId = user.Id,
            IdempotencyKey = normalizedKey,
            PaymentMethod = request.PaymentMethod,
            PaymentStatus = request.PaymentMethod == PaymentMethod.Cod ? PaymentStatus.CodPending : PaymentStatus.Pending,
            SubtotalPaise = orderSubtotalPaise,
            DiscountPaise = orderDiscountPaise,
            ShippingPaise = orderShippingPaise,
            TaxPaise = orderTaxPaise,
            TotalPaise = orderTotalPaise,
            ShippingAddressSnapshotJson = JsonSerializer.Serialize(address),
            CouponCode = coupon?.Code
        };

        db.Orders.Add(order);

        // Split discount and shipping proportionally with zero rounding drift on the final SubOrder
        long allocatedDiscount = 0;
        long allocatedShipping = 0;
        var initialStatus = request.PaymentMethod == PaymentMethod.Cod
            ? SubOrderStatus.PendingConfirmation
            : SubOrderStatus.PendingPayment;

        for (var idx = 0; idx < sellerGroups.Count; idx++)
        {
            var group = sellerGroups[idx];
            var seller = group.Key;
            var subSubtotal = groupSubtotals[seller.Id];
            var subTax = groupTaxes[seller.Id];
            var isLast = idx == sellerGroups.Count - 1;

            var subDiscount = isLast
                ? orderDiscountPaise - allocatedDiscount
                : (orderSubtotalPaise > 0 ? (orderDiscountPaise * subSubtotal) / orderSubtotalPaise : 0L);

            var subShipping = isLast
                ? orderShippingPaise - allocatedShipping
                : (orderSubtotalPaise > 0 ? (orderShippingPaise * subSubtotal) / orderSubtotalPaise : 0L);

            allocatedDiscount += subDiscount;
            allocatedShipping += subShipping;

            var subTotal = subSubtotal - subDiscount + subShipping + subTax;
            var commissionPaise = (subSubtotal * seller.CommissionRateBps) / 10000L;

            var subOrder = new SubOrder
            {
                SubOrderNumber = $"{orderNumber}-{idx + 1}",
                Order = order,
                SellerProfileId = seller.Id,
                Status = initialStatus,
                SubtotalPaise = subSubtotal,
                ShippingPaise = subShipping,
                TaxPaise = subTax,
                CommissionPaise = commissionPaise,
                TotalPaise = subTotal
            };

            foreach (var item in group)
            {
                var v = item.ProductVariant;
                var lineSub = v.PricePaise * item.Quantity;
                var lineTax = (lineSub * v.GstRateBps) / 10000L;

                subOrder.Items.Add(new OrderItem
                {
                    ProductId = v.ProductId,
                    ProductVariantId = v.Id,
                    ProductTitleSnapshot = v.Product.Title,
                    VariantLabelSnapshot = v.Label,
                    SkuSnapshot = v.Sku,
                    UnitPricePaise = v.PricePaise,
                    Quantity = item.Quantity,
                    GstRateBps = v.GstRateBps,
                    TaxPaise = lineTax,
                    LineTotalPaise = lineSub + lineTax
                });
            }

            subOrder.StatusHistory.Add(new SubOrderStatusHistory
            {
                FromStatus = initialStatus,
                ToStatus = initialStatus,
                ChangedByUserId = user.Id,
                Note = "SubOrder created at checkout"
            });

            order.SubOrders.Add(subOrder);
        }

        if (request.PaymentMethod == PaymentMethod.Prepaid)
        {
            var gatewayOrder = await paymentGateway.CreateOrderAsync(orderTotalPaise, "INR", orderNumber, ct);
            order.Payments.Add(new Payment
            {
                GatewayName = gatewayOrder.GatewayName,
                ExternalOrderId = gatewayOrder.ExternalOrderId,
                AmountPaise = orderTotalPaise,
                Currency = "INR",
                Status = PaymentStatus.Pending,
                RawResponseJson = gatewayOrder.RawResponseJson
            });

            db.OutboxEvents.Add(new OutboxEvent
            {
                EventType = "OrderCreatedPrepaid",
                PayloadJson = JsonSerializer.Serialize(new { orderNumber, totalPaise = orderTotalPaise }),
                Status = OutboxEventStatus.Pending,
                NextAttemptAt = DateTimeOffset.UtcNow
            });
        }
        else
        {
            db.OutboxEvents.Add(new OutboxEvent
            {
                EventType = "OrderCreatedCod",
                PayloadJson = JsonSerializer.Serialize(new { orderNumber, totalPaise = orderTotalPaise }),
                Status = OutboxEventStatus.Pending,
                NextAttemptAt = DateTimeOffset.UtcNow
            });
        }

        // Clear cart
        foreach (var item in cart.Items.ToList())
        {
            db.CartItems.Remove(item);
        }
        cart.UpdatedAt = DateTimeOffset.UtcNow;

        try
        {
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            await transaction.RollbackAsync(ct);
            return TypedResults.Conflict(new { title = "Stock changed during checkout. Please retry." });
        }

        return TypedResults.Created($"/api/Orders/{order.Id}", order);
    }

    public async Task<IResult> GetMyOrders(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        IApplicationDbContext db = null!,
        IUser user = null!,
        CancellationToken ct = default)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = db.Orders
            .AsNoTracking()
            .Where(o => o.BuyerUserId == user.Id)
            .OrderByDescending(o => o.Created);

        var totalCount = await query.CountAsync(ct);
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(o => o.SubOrders)
            .ToListAsync(ct);

        return TypedResults.Ok(new { items, totalCount, page, pageSize });
    }

    public async Task<IResult> GetOrderById(int id, IApplicationDbContext db, IUser user, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.SubOrders)
                .ThenInclude(so => so.Items)
            .Include(o => o.SubOrders)
                .ThenInclude(so => so.StatusHistory)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == id && o.BuyerUserId == user.Id, ct);

        return order is null ? TypedResults.NotFound() : TypedResults.Ok(order);
    }
}
