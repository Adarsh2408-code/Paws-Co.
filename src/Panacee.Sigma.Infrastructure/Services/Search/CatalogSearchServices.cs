using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Infrastructure.Services.Search;

public sealed class EfCatalogSearchService : ISearchService
{
    private readonly IApplicationDbContext _db;

    public EfCatalogSearchService(IApplicationDbContext db) => _db = db;

    public async Task<CatalogSearchResult> SearchAsync(CatalogSearchQuery query, CancellationToken ct = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var products = _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Variants)
            .Where(p => p.Status == ProductStatus.Active);

        if (!string.IsNullOrWhiteSpace(query.Keyword))
        {
            var kw = query.Keyword.Trim().ToLower();
            products = products.Where(p => p.Title.ToLower().Contains(kw) || p.Description.ToLower().Contains(kw));
        }

        if (query.Species.HasValue) products = products.Where(p => p.Species == query.Species.Value);
        if (query.CategoryId.HasValue) products = products.Where(p => p.CategoryId == query.CategoryId.Value);
        if (!string.IsNullOrWhiteSpace(query.CategorySlug)) products = products.Where(p => p.Category.Slug == query.CategorySlug);
        if (query.BrandId.HasValue) products = products.Where(p => p.BrandId == query.BrandId.Value);
        if (query.LifeStage.HasValue) products = products.Where(p => p.LifeStage == query.LifeStage.Value);
        if (query.BreedSize.HasValue) products = products.Where(p => p.BreedSize == query.BreedSize.Value);
        if (!string.IsNullOrWhiteSpace(query.DietaryTag)) products = products.Where(p => p.DietaryTagsCsv != null && p.DietaryTagsCsv.Contains(query.DietaryTag));
        if (query.MinPricePaise.HasValue) products = products.Where(p => p.MinPricePaise >= query.MinPricePaise.Value);
        if (query.MaxPricePaise.HasValue) products = products.Where(p => p.MinPricePaise <= query.MaxPricePaise.Value);
        if (query.MinRating.HasValue) products = products.Where(p => p.AverageRating >= query.MinRating.Value);
        if (query.InStockOnly) products = products.Where(p => p.Variants.Any(v => v.IsActive && v.StockQuantity > 0));

        products = query.Sort?.ToLowerInvariant() switch
        {
            "price_asc" => products.OrderBy(p => p.MinPricePaise),
            "price_desc" => products.OrderByDescending(p => p.MinPricePaise),
            "rating" => products.OrderByDescending(p => p.AverageRating),
            "newest" => products.OrderByDescending(p => p.Created),
            _ => products.OrderByDescending(p => p.ReviewCount).ThenByDescending(p => p.AverageRating)
        };

        var totalCount = await products.LongCountAsync(ct);
        var items = await products
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new CatalogSearchItem(
                p.Id,
                p.Title,
                p.Slug,
                p.Species,
                p.MinPricePaise,
                p.AverageRating,
                p.ReviewCount,
                p.Variants.Any(v => v.IsActive && v.StockQuantity > 0)))
            .ToListAsync(ct);

        return new CatalogSearchResult(items, totalCount, page, pageSize);
    }

    public Task IndexProductAsync(int productId, CancellationToken ct = default) => Task.CompletedTask;
    public Task RemoveProductAsync(int productId, CancellationToken ct = default) => Task.CompletedTask;
}

public sealed class MeilisearchCatalogSearchService : ISearchService
{
    private readonly HttpClient _httpClient;
    private readonly IApplicationDbContext _db;
    private readonly string _indexName;

    public MeilisearchCatalogSearchService(
        HttpClient httpClient,
        IApplicationDbContext db,
        IConfiguration configuration)
    {
        _httpClient = httpClient;
        _db = db;
        _indexName = configuration["Search:Meilisearch:IndexName"] ?? "products";

        var baseUrl = configuration["Search:Meilisearch:Url"] ?? "http://localhost:7700";
        if (_httpClient.BaseAddress is null)
        {
            _httpClient.BaseAddress = new Uri(baseUrl.TrimEnd('/') + "/");
        }

        var apiKey = configuration["Search:Meilisearch:ApiKey"];
        if (!string.IsNullOrWhiteSpace(apiKey))
        {
            _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        }
    }

    public static object BuildSearchPayload(CatalogSearchQuery query)
    {
        var filters = new List<string> { "status = \"Active\"" };
        if (query.Species.HasValue) filters.Add($"species = \"{query.Species.Value}\"");
        if (query.CategoryId.HasValue) filters.Add($"categoryId = {query.CategoryId.Value}");
        if (!string.IsNullOrWhiteSpace(query.CategorySlug)) filters.Add($"categorySlug = \"{query.CategorySlug}\"");
        if (query.BrandId.HasValue) filters.Add($"brandId = {query.BrandId.Value}");
        if (query.LifeStage.HasValue) filters.Add($"lifeStage = \"{query.LifeStage.Value}\"");
        if (query.BreedSize.HasValue) filters.Add($"breedSize = \"{query.BreedSize.Value}\"");
        if (!string.IsNullOrWhiteSpace(query.DietaryTag)) filters.Add($"dietaryTags = \"{query.DietaryTag}\"");
        if (query.MinPricePaise.HasValue) filters.Add($"minPricePaise >= {query.MinPricePaise.Value}");
        if (query.MaxPricePaise.HasValue) filters.Add($"minPricePaise <= {query.MaxPricePaise.Value}");
        if (query.MinRating.HasValue) filters.Add($"averageRating >= {query.MinRating.Value}");
        if (query.InStockOnly) filters.Add("inStock = true");

        string[]? sort = query.Sort?.ToLowerInvariant() switch
        {
            "price_asc" => ["minPricePaise:asc"],
            "price_desc" => ["minPricePaise:desc"],
            "rating" => ["averageRating:desc"],
            "newest" => ["createdAt:desc"],
            _ => null
        };

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        return new
        {
            q = query.Keyword ?? string.Empty,
            filter = filters,
            sort,
            offset = (page - 1) * pageSize,
            limit = pageSize
        };
    }

    public async Task<CatalogSearchResult> SearchAsync(CatalogSearchQuery query, CancellationToken ct = default)
    {
        var payload = JsonSerializer.Serialize(BuildSearchPayload(query));
        using var content = new StringContent(payload, Encoding.UTF8, "application/json");
        using var response = await _httpClient.PostAsync($"indexes/{_indexName}/search", content, ct);
        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadAsStringAsync(ct);
        using var doc = JsonDocument.Parse(body);
        var root = doc.RootElement;

        var total = root.TryGetProperty("estimatedTotalHits", out var t) ? t.GetInt64() : 0L;
        var items = new List<CatalogSearchItem>();
        if (root.TryGetProperty("hits", out var hits))
        {
            foreach (var hit in hits.EnumerateArray())
            {
                items.Add(new CatalogSearchItem(
                    hit.GetProperty("id").GetInt32(),
                    hit.GetProperty("title").GetString() ?? string.Empty,
                    hit.GetProperty("slug").GetString() ?? string.Empty,
                    Enum.TryParse<PetSpecies>(hit.GetProperty("species").GetString(), out var sp) ? sp : PetSpecies.Dog,
                    hit.GetProperty("minPricePaise").GetInt64(),
                    hit.TryGetProperty("averageRating", out var r) ? r.GetDecimal() : 0m,
                    hit.TryGetProperty("reviewCount", out var rc) ? rc.GetInt32() : 0,
                    hit.TryGetProperty("inStock", out var ins) && ins.GetBoolean()));
            }
        }

        return new CatalogSearchResult(items, total, Math.Max(1, query.Page), Math.Clamp(query.PageSize, 1, 100));
    }

    public async Task IndexProductAsync(int productId, CancellationToken ct = default)
    {
        var product = await _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == productId, ct);

        if (product is null || product.Status != ProductStatus.Active)
        {
            await RemoveProductAsync(productId, ct);
            return;
        }

        var doc = new[]
        {
            new
            {
                id = product.Id,
                title = product.Title,
                slug = product.Slug,
                status = product.Status.ToString(),
                species = product.Species.ToString(),
                categoryId = product.CategoryId,
                categorySlug = product.Category.Slug,
                brandId = product.BrandId,
                lifeStage = product.LifeStage.ToString(),
                breedSize = product.BreedSize.ToString(),
                dietaryTags = (product.DietaryTagsCsv ?? string.Empty)
                    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries),
                minPricePaise = product.MinPricePaise,
                averageRating = product.AverageRating,
                reviewCount = product.ReviewCount,
                inStock = product.Variants.Any(v => v.IsActive && v.StockQuantity > 0),
                createdAt = product.Created.ToUnixTimeSeconds()
            }
        };

        using var content = new StringContent(JsonSerializer.Serialize(doc), Encoding.UTF8, "application/json");
        using var response = await _httpClient.PostAsync($"indexes/{_indexName}/documents", content, ct);
        response.EnsureSuccessStatusCode();
    }

    public async Task RemoveProductAsync(int productId, CancellationToken ct = default)
    {
        using var response = await _httpClient.DeleteAsync($"indexes/{_indexName}/documents/{productId}", ct);
        response.EnsureSuccessStatusCode();
    }
}
