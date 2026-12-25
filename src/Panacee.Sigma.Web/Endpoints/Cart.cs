using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public sealed record AddCartItemRequest(int VariantId, int Quantity);
public sealed record UpdateCartItemRequest(int Quantity);
public sealed record MergeCartItemRequest(int VariantId, int Quantity);

public class Cart : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(GetCart);
        groupBuilder.MapPost(AddItem, "items");
        groupBuilder.MapPatch(UpdateItem, "items/{variantId:int}");
        groupBuilder.MapDelete(DeleteItem, "items/{variantId:int}");
        groupBuilder.MapPost(MergeGuestCart, "merge");
    }

    public async Task<IResult> GetCart(
        [FromQuery] string? couponCode,
        IApplicationDbContext db,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var cart = await db.Carts
            .AsNoTracking()
            .Include(c => c.Items)
                .ThenInclude(i => i.ProductVariant)
                    .ThenInclude(v => v.Product)
                        .ThenInclude(p => p.SellerProfile)
            .FirstOrDefaultAsync(c => c.UserId == user.Id, ct);

        if (cart is null || cart.Items.Count == 0)
        {
            return TypedResults.Ok(new
            {
                groups = Array.Empty<object>(),
                subtotalPaise = 0L,
                estimatedShippingPaise = 0L,
                estimatedTaxPaise = 0L,
                discountPaise = 0L,
                grandTotalPaise = 0L
            });
        }

        long subtotalPaise = 0;
        long taxPaise = 0;

        var groups = cart.Items
            .GroupBy(i => i.ProductVariant.Product.SellerProfile)
            .Select(g =>
            {
                var items = g.Select(i =>
                {
                    var v = i.ProductVariant;
                    var lineSubtotal = v.PricePaise * i.Quantity;
                    var lineTax = (lineSubtotal * v.GstRateBps) / 10000L;
                    subtotalPaise += lineSubtotal;
                    taxPaise += lineTax;

                    var stockFlag = v.StockQuantity <= 0
                        ? "OutOfStock"
                        : v.StockQuantity <= 5
                            ? "LowStock"
                            : "Available";

                    return new
                    {
                        variantId = v.Id,
                        productId = v.ProductId,
                        productTitle = v.Product.Title,
                        variantLabel = v.Label,
                        sku = v.Sku,
                        unitPricePaise = v.PricePaise,
                        quantity = i.Quantity,
                        lineSubtotalPaise = lineSubtotal,
                        lineTaxPaise = lineTax,
                        stockQuantity = v.StockQuantity,
                        stockFlag
                    };
                }).ToList();

                return new
                {
                    sellerProfileId = g.Key.Id,
                    storeName = g.Key.StoreName,
                    items
                };
            }).ToList();

        long shippingPaise = subtotalPaise >= 99900L ? 0L : 4900L;
        long discountPaise = 0L;

        if (!string.IsNullOrWhiteSpace(couponCode))
        {
            var now = DateTimeOffset.UtcNow;
            var coupon = await db.Coupons
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.Code == couponCode.Trim().ToUpperInvariant() && c.IsActive, ct);

            if (coupon is not null &&
                coupon.ValidFrom <= now &&
                coupon.ValidTo >= now &&
                (!coupon.UsageLimit.HasValue || coupon.UsedCount < coupon.UsageLimit.Value) &&
                subtotalPaise >= coupon.MinOrderPaise)
            {
                discountPaise = coupon.DiscountType == CouponDiscountType.FlatPaise
                    ? coupon.Value
                    : (subtotalPaise * coupon.Value) / 10000L;

                if (coupon.MaxDiscountPaise.HasValue && discountPaise > coupon.MaxDiscountPaise.Value)
                {
                    discountPaise = coupon.MaxDiscountPaise.Value;
                }
            }
        }

        var grandTotalPaise = Math.Max(0L, subtotalPaise - discountPaise + shippingPaise + taxPaise);

        return TypedResults.Ok(new
        {
            groups,
            subtotalPaise,
            estimatedShippingPaise = shippingPaise,
            estimatedTaxPaise = taxPaise,
            discountPaise,
            grandTotalPaise
        });
    }

    public async Task<IResult> AddItem(
        [FromBody] AddCartItemRequest request,
        IApplicationDbContext db,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();
        if (request.Quantity <= 0) return TypedResults.BadRequest(new { message = "Quantity must be greater than zero." });

        var variant = await db.ProductVariants.FirstOrDefaultAsync(v => v.Id == request.VariantId && v.IsActive, ct);
        if (variant is null) return TypedResults.NotFound(new { message = "Variant not found or inactive." });
        if (variant.StockQuantity < request.Quantity) return TypedResults.Conflict(new { message = "Insufficient stock." });

        var cart = await GetOrCreateCartAsync(db, user.Id, ct);
        var existing = cart.Items.FirstOrDefault(i => i.ProductVariantId == request.VariantId);
        if (existing is not null)
        {
            existing.Quantity = Math.Min(variant.StockQuantity, existing.Quantity + request.Quantity);
        }
        else
        {
            cart.Items.Add(new CartItem
            {
                CartId = cart.Id,
                ProductVariantId = request.VariantId,
                Quantity = request.Quantity
            });
        }

        cart.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        return TypedResults.Ok();
    }

    public async Task<IResult> UpdateItem(
        int variantId,
        [FromBody] UpdateCartItemRequest request,
        IApplicationDbContext db,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var cart = await db.Carts.Include(c => c.Items).FirstOrDefaultAsync(c => c.UserId == user.Id, ct);
        var item = cart?.Items.FirstOrDefault(i => i.ProductVariantId == variantId);
        if (cart is null || item is null) return TypedResults.NotFound();

        if (request.Quantity <= 0)
        {
            db.CartItems.Remove(item);
        }
        else
        {
            var variant = await db.ProductVariants.FirstOrDefaultAsync(v => v.Id == variantId && v.IsActive, ct);
            if (variant is null) return TypedResults.NotFound();
            if (variant.StockQuantity < request.Quantity) return TypedResults.Conflict(new { message = "Insufficient stock." });
            item.Quantity = request.Quantity;
        }

        cart.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        return TypedResults.Ok();
    }

    public async Task<IResult> DeleteItem(int variantId, IApplicationDbContext db, IUser user, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var cart = await db.Carts.Include(c => c.Items).FirstOrDefaultAsync(c => c.UserId == user.Id, ct);
        var item = cart?.Items.FirstOrDefault(i => i.ProductVariantId == variantId);
        if (cart is null || item is null) return TypedResults.NotFound();

        db.CartItems.Remove(item);
        cart.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    public async Task<IResult> MergeGuestCart(
        [FromBody] List<MergeCartItemRequest> guestItems,
        IApplicationDbContext db,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();
        if (guestItems.Count == 0) return TypedResults.Ok();

        var cart = await GetOrCreateCartAsync(db, user.Id, ct);
        var variantIds = guestItems.Select(g => g.VariantId).Distinct().ToList();
        var variants = await db.ProductVariants
            .Where(v => variantIds.Contains(v.Id) && v.IsActive && v.StockQuantity > 0)
            .ToDictionaryAsync(v => v.Id, ct);

        foreach (var guest in guestItems)
        {
            if (guest.Quantity <= 0 || !variants.TryGetValue(guest.VariantId, out var variant))
            {
                continue;
            }

            var existing = cart.Items.FirstOrDefault(i => i.ProductVariantId == guest.VariantId);
            if (existing is not null)
            {
                existing.Quantity = Math.Min(variant.StockQuantity, existing.Quantity + guest.Quantity);
            }
            else
            {
                cart.Items.Add(new CartItem
                {
                    CartId = cart.Id,
                    ProductVariantId = guest.VariantId,
                    Quantity = Math.Min(variant.StockQuantity, guest.Quantity)
                });
            }
        }

        cart.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        return TypedResults.Ok();
    }

    private static async Task<Domain.Entities.Cart> GetOrCreateCartAsync(IApplicationDbContext db, string userId, CancellationToken ct)
    {
        var cart = await db.Carts.Include(c => c.Items).FirstOrDefaultAsync(c => c.UserId == userId, ct);
        if (cart is not null) return cart;

        cart = new Domain.Entities.Cart { UserId = userId, UpdatedAt = DateTimeOffset.UtcNow };
        db.Carts.Add(cart);
        await db.SaveChangesAsync(ct);
        return cart;
    }
}
