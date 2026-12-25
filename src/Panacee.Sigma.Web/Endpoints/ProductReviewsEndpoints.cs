using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class ProductReviewsEndpoints : EndpointGroupBase
{
    public override string GroupName => "products";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetReviews, "{id:int}/reviews").AllowAnonymous();
        groupBuilder.MapPost(CreateReview, "{id:int}/reviews").RequireAuthorization();
    }

    public async Task<Ok<List<ProductReviewDto>>> GetReviews(
        int id,
        int? page,
        int? pageSize,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var p = Math.Max(1, page ?? 1);
        var ps = Math.Clamp(pageSize ?? 20, 1, 50);

        var items = await context.ProductReviews
            .AsNoTracking()
            .Where(r => r.ProductId == id)
            .OrderByDescending(r => r.Id)
            .Skip((p - 1) * ps)
            .Take(ps)
            .Select(r => new ProductReviewDto(r.Id, r.ProductId, r.Rating, r.Title, r.Body, r.Created))
            .ToListAsync(ct);

        return TypedResults.Ok(items);
    }

    public async Task<Results<Created<ProductReviewDto>, NotFound, ForbidHttpResult, Conflict<string>, BadRequest<string>>> CreateReview(
        int id,
        CreateReviewRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (request.Rating < 1 || request.Rating > 5)
            return TypedResults.BadRequest("Rating must be between 1 and 5.");

        var product = await context.Products.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (product is null)
            return TypedResults.NotFound();

        var existing = await context.ProductReviews
            .AnyAsync(r => r.ProductId == id && r.BuyerUserId == currentUser.Id, ct);
        if (existing)
            return TypedResults.Conflict("You have already reviewed this product.");

        var deliveredSubOrderId = await context.OrderItems
            .Where(i => i.ProductId == id &&
                        i.SubOrder.Order.BuyerUserId == currentUser.Id &&
                        i.SubOrder.Status == SubOrderStatus.Delivered)
            .Select(i => (int?)i.SubOrderId)
            .FirstOrDefaultAsync(ct);

        if (deliveredSubOrderId is null)
            return TypedResults.Forbid();

        var review = new ProductReview
        {
            ProductId = id,
            BuyerUserId = currentUser.Id!,
            SubOrderId = deliveredSubOrderId.Value,
            Rating = request.Rating,
            Title = request.Title?.Trim(),
            Body = request.Body?.Trim() ?? string.Empty,
            IsVerifiedPurchase = true
        };

        context.ProductReviews.Add(review);
        await context.SaveChangesAsync(ct);

        // Recalculate AverageRating & ReviewCount atomically
        var stats = await context.ProductReviews
            .Where(r => r.ProductId == id)
            .GroupBy(r => r.ProductId)
            .Select(g => new { Avg = g.Average(r => r.Rating), Count = g.Count() })
            .FirstAsync(ct);

        product.AverageRating = Math.Round((decimal)stats.Avg, 2);
        product.ReviewCount = stats.Count;
        await context.SaveChangesAsync(ct);

        var dto = new ProductReviewDto(review.Id, review.ProductId, review.Rating, review.Title, review.Body, review.Created);
        return TypedResults.Created($"/api/products/{id}/reviews/{review.Id}", dto);
    }
}

public record CreateReviewRequest(int Rating, string? Title = null, string? Body = null);
public record ProductReviewDto(int Id, int ProductId, int Rating, string? Title, string? Body, DateTimeOffset Created);
