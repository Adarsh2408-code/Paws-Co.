namespace Panacee.Sigma.Application.Common.Interfaces;

public record CatalogSearchRequest(
    string? Query = null,
    string? Species = null,
    int? CategoryId = null,
    string? CategorySlug = null,
    int? BrandId = null,
    string? LifeStage = null,
    string? BreedSize = null,
    string? DietaryTag = null,
    long? MinPricePaise = null,
    long? MaxPricePaise = null,
    double? MinRating = null,
    bool InStockOnly = false,
    string? Sort = "relevance",
    int Page = 1,
    int PageSize = 20);

public record ProductListItemDto(
    int Id,
    string Title,
    string Slug,
    string? Species,
    string? LifeStage,
    string? BreedSize,
    long MinPricePaise,
    double AverageRating,
    int RatingCount,
    int CategoryId,
    string CategoryName,
    string CategorySlug,
    int? BrandId,
    string? BrandName,
    string? ThumbnailUrl,
    bool InStock);

public record CatalogSearchResult(
    IReadOnlyList<ProductListItemDto> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);

public interface ISearchService
{
    Task<CatalogSearchResult> SearchProductsAsync(CatalogSearchRequest request, CancellationToken cancellationToken = default);
}
