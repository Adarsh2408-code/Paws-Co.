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
        decimal? minRating,
        bool? inStockOnly,
        string? sort,
        int? page,
        int? pageSize,
        ISearchService searchService,
        CancellationToken ct)
    {
        PetSpecies? parsedSpecies = Enum.TryParse<PetSpecies>(species, true, out var sp) ? sp : null;
        PetLifeStage? parsedLifeStage = Enum.TryParse<PetLifeStage>(lifeStage, true, out var ls) ? ls : null;
        PetBreedSize? parsedBreedSize = Enum.TryParse<PetBreedSize>(breedSize, true, out var bs) ? bs : null;

        var req = new CatalogSearchQuery(
            q, parsedSpecies, categoryId, categorySlug, brandId,
            parsedLifeStage, parsedBreedSize, dietaryTag,
            minPricePaise, maxPricePaise, minRating,
            inStockOnly ?? false, sort ?? "relevance",
            page ?? 1, pageSize ?? 20);

        var result = await searchService.SearchAsync(req, ct);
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
            .Include(p => p.Media.Where(m => m.ProcessingStatus == MediaProcessingStatus.Ready).OrderBy(m => m.SortOrder))
            .FirstOrDefaultAsync(p => p.Slug.ToLower() == normalized && p.Status == ProductStatus.Active, ct);

        if (product is null)
            return TypedResults.NotFound();

        var dto = new ProductDetailDto(
            product.Id,
            product.Title,
            product.Slug,
            product.Description,
            product.Species.ToString(),
            product.LifeStage.ToString(),
            product.BreedSize.ToString(),
            product.DietaryTagsCsv,
            product.MinPricePaise,
            (double)product.AverageRating,
            product.ReviewCount,
            new ProductCategoryDto(product.Category.Id, product.Category.Name, product.Category.Slug, product.Category.ReturnWindowDays),
            product.Brand is null ? null : new BrandDto(product.Brand.Id, product.Brand.Name, product.Brand.Slug, product.Brand.LogoUrl, product.Brand.IsVerified),
            new ProductSellerSummaryDto(product.SellerProfile.Id, product.SellerProfile.StoreName, product.SellerProfile.Slug, product.SellerProfile.KycStatus == KycStatus.Approved, 0),
            product.Variants.OrderBy(v => v.PricePaise).Select(v => new ProductVariantDto(v.Id, v.Sku, v.Label, v.PricePaise, v.MrpPaise, v.StockQuantity, v.WeightGrams, v.IsActive)).ToList(),
            product.Media.OrderBy(m => m.SortOrder).Select(m => new ProductMediaDto(m.Id, m.FullUrl ?? m.CardUrl ?? m.OriginalUrl, m.ThumbUrl, m.CardUrl, m.FullUrl, m.VideoUrl, product.Title, m.SortOrder)).ToList());

        return TypedResults.Ok(dto);
    }
}

public record ProductCategoryDto(int Id, string Name, string Slug, int ReturnWindowDays);

public record ProductSellerSummaryDto(int Id, string StoreName, string Slug, bool IsVerifiedBadge, double AverageRating);

public record ProductVariantDto(int Id, string Sku, string Title, long PricePaise, long? MrpPaise, int StockQuantity, int? WeightGrams, bool IsActive);

public record ProductMediaDto(int Id, string Url, string? ThumbUrl, string? CardUrl, string? FullUrl, string? VideoUrl, string? AltText, int SortOrder);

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
