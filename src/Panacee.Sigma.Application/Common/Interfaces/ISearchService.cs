using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Common.Interfaces;

public sealed record CatalogSearchQuery(
    string? Keyword = null,
    PetSpecies? Species = null,
    int? CategoryId = null,
    string? CategorySlug = null,
    int? BrandId = null,
    PetLifeStage? LifeStage = null,
    PetBreedSize? BreedSize = null,
    string? DietaryTag = null,
    long? MinPricePaise = null,
    long? MaxPricePaise = null,
    decimal? MinRating = null,
    bool InStockOnly = false,
    string Sort = "relevance",
    int Page = 1,
    int PageSize = 20);

public sealed record CatalogSearchItem(
    int ProductId,
    string Title,
    string Slug,
    PetSpecies Species,
    long MinPricePaise,
    decimal AverageRating,
    int ReviewCount,
    bool InStock);

public sealed record CatalogSearchResult(
    IReadOnlyList<CatalogSearchItem> Items,
    long TotalCount,
    int Page,
    int PageSize);

public interface ISearchService
{
    Task<CatalogSearchResult> SearchAsync(CatalogSearchQuery query, CancellationToken ct = default);
    Task IndexProductAsync(int productId, CancellationToken ct = default);
    Task RemoveProductAsync(int productId, CancellationToken ct = default);
}
