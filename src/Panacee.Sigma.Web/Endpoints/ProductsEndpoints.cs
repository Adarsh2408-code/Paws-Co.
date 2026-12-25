using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class ProductsEndpoints : EndpointGroupBase
{
    public override string GroupName => "products";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(SearchProducts, "").AllowAnonymous();
        groupBuilder.MapGet(GetProductBySlug, "{slug}").AllowAnonymous();
    }

    public async Task<Ok<CatalogSearchResult>> SearchProducts(
        string? q,
        string? species,
        int? categoryId,
        string? categorySlug,
        int? brandId,
        string? lifeStage,
        string? breedSize,
        string? dietaryTag,
        long? minPricePaise,
        long? maxPricePaise,
        double? minRating,
        bool? inStockOnly,
        string? sort,
        int? page,
        int? pageSize,
        ISearchService searchService,
        CancellationToken ct)
    {
        var req = new CatalogSearchRequest(
            q, species, categoryId, categorySlug, brandId,
            lifeStage, breedSize, dietaryTag,
            minPricePaise, maxPricePaise, minRating,
            inStockOnly ?? false, sort ?? "relevance",
            page ?? 1, pageSize ?? 20);

        var result = await searchService.SearchProductsAsync(req, ct);
        return TypedResults.Ok(result);
    }

    public async Task<Results<Ok<ProductDetailDto>, NotFound>> GetProductBySlug(
        string slug,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var normalized = slug.Trim().ToLowerInvariant();
        var product = await context.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Brand)
            .Include(p => p.SellerProfile)
            .Include(p => p.Variants.Where(v => v.IsActive))
            .Include(p => p.Media.Where(m => m.Status == MediaStatus.Ready).OrderBy(m => m.SortOrder))
            .FirstOrDefaultAsync(p => p.Slug.ToLower() == normalized && p.Status == ProductStatus.Active, ct);

        if (product is null)
            return TypedResults.NotFound();

        var dto = new ProductDetailDto(
            product.Id,
            product.Title,
            product.Slug,
            product.Description,
            product.Species,
            product.LifeStage,
            product.BreedSize,
            product.DietaryTags,
            product.MinPricePaise,
            product.AverageRating,
            product.RatingCount,
            new ProductCategoryDto(product.Category.Id, product.Category.Name, product.Category.Slug, product.Category.ReturnWindowDays),
            product.Brand is null ? null : new BrandDto(product.Brand.Id, product.Brand.Name, product.Brand.Slug, product.Brand.LogoUrl, product.Brand.IsVerified),
            new ProductSellerSummaryDto(product.SellerProfile.Id, product.SellerProfile.StoreName, product.SellerProfile.Slug, product.SellerProfile.IsVerifiedBadge, product.SellerProfile.AverageRating),
            product.Variants.OrderBy(v => v.PricePaise).Select(v => new ProductVariantDto(v.Id, v.Sku, v.Title, v.PricePaise, v.MrpPaise, v.StockQuantity, v.WeightGrams, v.IsActive)).ToList(),
            product.Media.OrderBy(m => m.SortOrder).Select(m => new ProductMediaDto(m.Id, m.Url, m.AltText, m.SortOrder)).ToList());

        return TypedResults.Ok(dto);
    }
}

public record ProductCategoryDto(int Id, string Name, string Slug, int ReturnWindowDays);

public record ProductSellerSummaryDto(int Id, string StoreName, string Slug, bool IsVerifiedBadge, double AverageRating);

public record ProductVariantDto(int Id, string Sku, string Title, long PricePaise, long? MrpPaise, int StockQuantity, int? WeightGrams, bool IsActive);

public record ProductMediaDto(int Id, string Url, string? AltText, int SortOrder);

public record ProductDetailDto(
    int Id,
    string Title,
    string Slug,
    string? Description,
    string? Species,
    string? LifeStage,
    string? BreedSize,
    string? DietaryTags,
    long MinPricePaise,
    double AverageRating,
    int RatingCount,
    ProductCategoryDto Category,
    BrandDto? Brand,
    ProductSellerSummaryDto Seller,
    List<ProductVariantDto> Variants,
    List<ProductMediaDto> Media);
