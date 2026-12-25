using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Infrastructure.Data;

namespace Panacee.Sigma.Infrastructure.Services.Search;

public class EfCatalogSearchService : ISearchService
{
    private readonly ApplicationDbContext _context;

    public EfCatalogSearchService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<CatalogSearchResult> SearchProductsAsync(
        CatalogSearchRequest request,
        CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, request.Page);
        var pageSize = Math.Clamp(request.PageSize, 1, 50);

        var query = _context.Products
            .AsNoTracking()
            .Where(p => p.Status == ProductStatus.Active);

        if (!string.IsNullOrWhiteSpace(request.Query))
        {
            var term = request.Query.Trim();
            var isNpgsql = _context.Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true;
            if (isNpgsql)
            {
                var pattern = $"%{term}%";
                query = query.Where(p =>
                    EF.Functions.Like(p.Title, pattern) ||
                    (p.Description != null && EF.Functions.Like(p.Description, pattern)));
            }
            else
            {
                var lower = term.ToLowerInvariant();
                query = query.Where(p =>
                    p.Title.ToLower().Contains(lower) ||
                    (p.Description != null && p.Description.ToLower().Contains(lower)));
            }
        }

        if (!string.IsNullOrWhiteSpace(request.Species))
        {
            var species = request.Species.Trim().ToLowerInvariant();
            query = query.Where(p => p.Species != null && p.Species.ToLower() == species);
        }

        if (request.CategoryId.HasValue)
        {
            var categoryId = request.CategoryId.Value;
            query = query.Where(p => p.CategoryId == categoryId || p.Category.ParentId == categoryId);
        }

        if (!string.IsNullOrWhiteSpace(request.CategorySlug))
        {
            var slug = request.CategorySlug.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.Category.Slug.ToLower() == slug ||
                (p.Category.Parent != null && p.Category.Parent.Slug.ToLower() == slug));
        }

        if (request.BrandId.HasValue)
        {
            query = query.Where(p => p.BrandId == request.BrandId.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.LifeStage))
        {
            var lifeStage = request.LifeStage.Trim().ToLowerInvariant();
            query = query.Where(p => p.LifeStage != null && p.LifeStage.ToLower() == lifeStage);
        }

        if (!string.IsNullOrWhiteSpace(request.BreedSize))
        {
            var breedSize = request.BreedSize.Trim().ToLowerInvariant();
            query = query.Where(p => p.BreedSize != null && p.BreedSize.ToLower() == breedSize);
        }

        if (!string.IsNullOrWhiteSpace(request.DietaryTag))
        {
            var tag = request.DietaryTag.Trim().ToLowerInvariant();
            query = query.Where(p => p.DietaryTags != null && p.DietaryTags.ToLower().Contains(tag));
        }

        if (request.MinPricePaise.HasValue)
        {
            query = query.Where(p => p.MinPricePaise >= request.MinPricePaise.Value);
        }

        if (request.MaxPricePaise.HasValue)
        {
            query = query.Where(p => p.MinPricePaise <= request.MaxPricePaise.Value);
        }

        if (request.MinRating.HasValue)
        {
            query = query.Where(p => p.AverageRating >= request.MinRating.Value);
        }

        if (request.InStockOnly)
        {
            query = query.Where(p => p.Variants.Any(v => v.IsActive && v.StockQuantity > 0));
        }

        query = (request.Sort ?? "relevance").Trim().ToLowerInvariant() switch
        {
            "price_asc" => query.OrderBy(p => p.MinPricePaise).ThenBy(p => p.Id),
            "price_desc" => query.OrderByDescending(p => p.MinPricePaise).ThenBy(p => p.Id),
            "rating" => query.OrderByDescending(p => p.AverageRating).ThenByDescending(p => p.RatingCount).ThenBy(p => p.Id),
            "newest" => query.OrderByDescending(p => p.Id),
            _ => query.OrderByDescending(p => p.RatingCount).ThenByDescending(p => p.AverageRating).ThenByDescending(p => p.Id)
        };

        var totalCount = await query.CountAsync(cancellationToken);
        var totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProductListItemDto(
                p.Id,
                p.Title,
                p.Slug,
                p.Species,
                p.LifeStage,
                p.BreedSize,
                p.MinPricePaise,
                p.AverageRating,
                p.RatingCount,
                p.CategoryId,
                p.Category.Name,
                p.Category.Slug,
                p.BrandId,
                p.Brand != null ? p.Brand.Name : null,
                p.Media
                    .Where(m => m.Status == MediaStatus.Ready)
                    .OrderBy(m => m.SortOrder)
                    .Select(m => m.Url)
                    .FirstOrDefault(),
                p.Variants.Any(v => v.IsActive && v.StockQuantity > 0)))
            .ToListAsync(cancellationToken);

        return new CatalogSearchResult(items, page, pageSize, totalCount, totalPages);
    }
}
