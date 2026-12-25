using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class SellerProductsEndpoints : EndpointGroupBase
{
    public override string GroupName => "seller/products";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(ListOwnProducts, "");
        groupBuilder.MapPost(CreateProduct, "");
        groupBuilder.MapPut(UpdateProduct, "{id:int}");
        groupBuilder.MapPatch(UpdateProductStatus, "{id:int}/status");
        groupBuilder.MapPost(AddVariant, "{id:int}/variants");
        groupBuilder.MapPut(UpdateVariant, "{id:int}/variants/{variantId:int}");
        groupBuilder.MapDelete(ArchiveVariant, "{id:int}/variants/{variantId:int}");
    }

    public async Task<Results<Ok<List<SellerProductSummaryDto>>, ForbidHttpResult>> ListOwnProducts(
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var items = await context.Products
            .AsNoTracking()
            .Where(p => p.SellerProfileId == seller.Id)
            .OrderByDescending(p => p.Id)
            .Select(p => new SellerProductSummaryDto(
                p.Id, p.Title, p.Slug, p.Status.ToString(), p.MinPricePaise, p.CategoryId, p.BrandId,
                p.Variants.Count(v => v.IsActive)))
            .ToListAsync(ct);

        return TypedResults.Ok(items);
    }

    public async Task<Results<Created<SellerProductSummaryDto>, BadRequest<string>, ForbidHttpResult>> CreateProduct(
        CreateSellerProductRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        if (string.IsNullOrWhiteSpace(request.Title) || request.CategoryId <= 0)
            return TypedResults.BadRequest("Title and valid CategoryId are required.");

        var slugBase = string.Join("-", request.Title.Trim().ToLowerInvariant()
            .Split(new[] { ' ', '_', '/', '\\' }, StringSplitOptions.RemoveEmptyEntries));
        var slug = $"{slugBase}-{Guid.NewGuid().ToString("N")[..6]}";

        var product = new Product
        {
            SellerProfileId = seller.Id,
            CategoryId = request.CategoryId,
            BrandId = request.BrandId,
            Title = request.Title.Trim(),
            Slug = slug,
            Description = request.Description?.Trim() ?? string.Empty,
            Species = Enum.TryParse<PetSpecies>(request.Species, true, out var sp) ? sp : PetSpecies.Dog,
            LifeStage = Enum.TryParse<PetLifeStage>(request.LifeStage, true, out var ls) ? ls : PetLifeStage.AllStages,
            BreedSize = Enum.TryParse<PetBreedSize>(request.BreedSize, true, out var bs) ? bs : PetBreedSize.AllSizes,
            DietaryTagsCsv = request.DietaryTags?.Trim(),
            Status = ProductStatus.Draft
        };

        if (request.Variants is { Count: > 0 })
        {
            foreach (var v in request.Variants)
            {
                product.Variants.Add(new ProductVariant
                {
                    Sku = v.Sku.Trim(),
                    Label = v.Title.Trim(),
                    PricePaise = v.PricePaise,
                    MrpPaise = v.MrpPaise ?? v.PricePaise,
                    StockQuantity = v.StockQuantity,
                    WeightGrams = v.WeightGrams ?? 0,
                    IsActive = true
                });
            }
        }

        RecalculateMinPrice(product);
        context.Products.Add(product);
        await context.SaveChangesAsync(ct);

        var dto = new SellerProductSummaryDto(
            product.Id, product.Title, product.Slug, product.Status.ToString(), product.MinPricePaise,
            product.CategoryId, product.BrandId, product.Variants.Count(v => v.IsActive));

        return TypedResults.Created($"/api/products/{product.Slug}", dto);
    }

    public async Task<Results<Ok<SellerProductSummaryDto>, NotFound, ForbidHttpResult>> UpdateProduct(
        int id,
        UpdateSellerProductRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null)
            return TypedResults.NotFound();

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        product.Title = request.Title.Trim();
        product.CategoryId = request.CategoryId;
        product.BrandId = request.BrandId;
        product.Description = request.Description?.Trim() ?? string.Empty;
        if (Enum.TryParse<PetSpecies>(request.Species, true, out var sp))
            product.Species = sp;
        if (Enum.TryParse<PetLifeStage>(request.LifeStage, true, out var ls))
            product.LifeStage = ls;
        if (Enum.TryParse<PetBreedSize>(request.BreedSize, true, out var bs))
            product.BreedSize = bs;
        product.DietaryTagsCsv = request.DietaryTags?.Trim();

        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new SellerProductSummaryDto(
            product.Id, product.Title, product.Slug, product.Status.ToString(), product.MinPricePaise,
            product.CategoryId, product.BrandId, product.Variants.Count(v => v.IsActive)));
    }

    public async Task<Results<Ok<SellerProductSummaryDto>, NotFound, ForbidHttpResult, BadRequest<string>>> UpdateProductStatus(
        int id,
        UpdateProductStatusRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null)
            return TypedResults.NotFound();

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        if (!Enum.TryParse<ProductStatus>(request.Status, ignoreCase: true, out var status))
            return TypedResults.BadRequest("Status must be Draft, PendingReview, Active, or Archived.");

        product.Status = status;
        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new SellerProductSummaryDto(
            product.Id, product.Title, product.Slug, product.Status.ToString(), product.MinPricePaise,
            product.CategoryId, product.BrandId, product.Variants.Count(v => v.IsActive)));
    }

    public async Task<Results<Created<ProductVariantDto>, NotFound, ForbidHttpResult>> AddVariant(
        int id,
        UpsertVariantRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null)
            return TypedResults.NotFound();

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        var variant = new ProductVariant
        {
            ProductId = product.Id,
            Sku = request.Sku.Trim(),
            Label = request.Title.Trim(),
            PricePaise = request.PricePaise,
            MrpPaise = request.MrpPaise ?? request.PricePaise,
            StockQuantity = request.StockQuantity,
            WeightGrams = request.WeightGrams ?? 0,
            IsActive = true
        };

        product.Variants.Add(variant);
        RecalculateMinPrice(product);
        await context.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/seller/products/{product.Id}/variants/{variant.Id}",
            new ProductVariantDto(variant.Id, variant.Sku, variant.Label, variant.PricePaise, variant.MrpPaise, variant.StockQuantity, variant.WeightGrams, variant.IsActive));
    }

    public async Task<Results<Ok<ProductVariantDto>, NotFound, ForbidHttpResult>> UpdateVariant(
        int id,
        int variantId,
        UpsertVariantRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null)
            return TypedResults.NotFound();

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        var variant = product.Variants.FirstOrDefault(v => v.Id == variantId);
        if (variant is null)
            return TypedResults.NotFound();

        variant.Sku = request.Sku.Trim();
        variant.Label = request.Title.Trim();
        variant.PricePaise = request.PricePaise;
        variant.MrpPaise = request.MrpPaise ?? request.PricePaise;
        variant.StockQuantity = request.StockQuantity;
        variant.WeightGrams = request.WeightGrams ?? variant.WeightGrams;
        if (request.IsActive.HasValue)
            variant.IsActive = request.IsActive.Value;

        RecalculateMinPrice(product);
        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new ProductVariantDto(variant.Id, variant.Sku, variant.Label, variant.PricePaise, variant.MrpPaise, variant.StockQuantity, variant.WeightGrams, variant.IsActive));
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> ArchiveVariant(
        int id,
        int variantId,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, ct);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (product is null)
            return TypedResults.NotFound();

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        var variant = product.Variants.FirstOrDefault(v => v.Id == variantId);
        if (variant is null)
            return TypedResults.NotFound();

        variant.IsActive = false;
        RecalculateMinPrice(product);
        await context.SaveChangesAsync(ct);

        return TypedResults.NoContent();
    }

    private static async Task<SellerProfile?> GetApprovedSellerAsync(IApplicationDbContext context, string? userId, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(userId))
            return null;

        return await context.SellerProfiles
            .FirstOrDefaultAsync(s => s.UserId == userId && s.KycStatus == KycStatus.Approved, ct);
    }

    public static void RecalculateMinPrice(Product product)
    {
        var active = product.Variants.Where(v => v.IsActive).ToList();
        product.MinPricePaise = active.Count == 0 ? 0 : active.Min(v => v.PricePaise);
    }
}

public record SellerProductSummaryDto(
    int Id,
    string Title,
    string Slug,
    string Status,
    long MinPricePaise,
    int CategoryId,
    int? BrandId,
    int ActiveVariantCount);

public record UpsertVariantRequest(
    string Sku,
    string Title,
    long PricePaise,
    long? MrpPaise,
    int StockQuantity,
    int? WeightGrams = null,
    bool? IsActive = null);

public record CreateSellerProductRequest(
    string Title,
    int CategoryId,
    int? BrandId,
    string? Description,
    string? Species,
    string? LifeStage,
    string? BreedSize,
    string? DietaryTags,
    List<UpsertVariantRequest>? Variants = null);

public record UpdateSellerProductRequest(
    string Title,
    int CategoryId,
    int? BrandId,
    string? Description,
    string? Species,
    string? LifeStage,
    string? BreedSize,
    string? DietaryTags);

public record UpdateProductStatusRequest(string Status);
