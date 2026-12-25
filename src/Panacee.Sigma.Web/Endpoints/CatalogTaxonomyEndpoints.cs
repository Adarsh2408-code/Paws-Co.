using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Constants;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class CategoriesEndpoints : EndpointGroupBase
{
    public override string GroupName => "categories";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetCategoriesTree, "").AllowAnonymous();
    }

    public async Task<Ok<List<CategoryTreeDto>>> GetCategoriesTree(
        string? species,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var all = await context.Categories
            .AsNoTracking()
            .Where(c => c.IsActive)
            .OrderBy(c => c.SortOrder)
            .ThenBy(c => c.Name)
            .ToListAsync(ct);

        var roots = all.Where(c => c.ParentCategoryId is null);
        if (!string.IsNullOrWhiteSpace(species))
        {
            var s = species.Trim().ToLowerInvariant();
            roots = roots.Where(c => c.Slug.Equals(s, StringComparison.OrdinalIgnoreCase) ||
                                     c.Name.Equals(s, StringComparison.OrdinalIgnoreCase) ||
                                     (c.Species.HasValue && c.Species.Value.ToString().Equals(s, StringComparison.OrdinalIgnoreCase)));
        }

        var lookup = all.ToLookup(c => c.ParentCategoryId);

        List<CategoryTreeDto> BuildChildren(int parentId) =>
            lookup[parentId]
                .Select(c => new CategoryTreeDto(
                    c.Id, c.Name, c.Slug, null, c.ReturnWindowDays, c.SortOrder, null,
                    BuildChildren(c.Id)))
                .ToList();

        var tree = roots
            .Select(r => new CategoryTreeDto(
                r.Id, r.Name, r.Slug, null, r.ReturnWindowDays, r.SortOrder, null,
                BuildChildren(r.Id)))
            .ToList();

        return TypedResults.Ok(tree);
    }
}

public class BrandsEndpoints : EndpointGroupBase
{
    public override string GroupName => "brands";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetBrands, "").AllowAnonymous();
    }

    public async Task<Ok<List<BrandDto>>> GetBrands(IApplicationDbContext context, CancellationToken ct)
    {
        var brands = await context.Brands
            .AsNoTracking()
            .OrderBy(b => b.Name)
            .Select(b => new BrandDto(b.Id, b.Name, b.Slug, b.LogoUrl, b.IsVerified))
            .ToListAsync(ct);

        return TypedResults.Ok(brands);
    }
}

public class AdminCategoriesEndpoints : EndpointGroupBase
{
    public override string GroupName => "admin/categories";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization(Policies.SectorConfigure);
        groupBuilder.MapPost(CreateCategory, "");
        groupBuilder.MapPut(UpdateCategory, "{id:int}");
        groupBuilder.MapDelete(DeleteCategory, "{id:int}");
    }

    public async Task<Results<Created<CategoryTreeDto>, BadRequest<string>>> CreateCategory(
        UpsertCategoryRequest request,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        PetSpecies? parsedSpecies = Enum.TryParse<PetSpecies>(request.Species, true, out var sp) ? sp : null;

        var category = new Category
        {
            ParentCategoryId = request.ParentId,
            Name = request.Name.Trim(),
            Slug = request.Slug.Trim().ToLowerInvariant(),
            Species = parsedSpecies,
            ReturnWindowDays = request.ReturnWindowDays ?? 7,
            IsConsumable = request.IsConsumable ?? false,
            CommissionRateBpsOverride = request.CommissionRateBpsOverride,
            SortOrder = request.SortOrder,
            IsActive = request.IsActive
        };

        context.Categories.Add(category);
        await context.SaveChangesAsync(ct);

        var dto = new CategoryTreeDto(category.Id, category.Name, category.Slug, request.Description, category.ReturnWindowDays, category.SortOrder, request.IconUrl, new());
        return TypedResults.Created($"/api/categories/{category.Slug}", dto);
    }

    public async Task<Results<Ok<CategoryTreeDto>, NotFound>> UpdateCategory(
        int id,
        UpsertCategoryRequest request,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var category = await context.Categories.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (category is null)
            return TypedResults.NotFound();

        category.ParentCategoryId = request.ParentId;
        category.Name = request.Name.Trim();
        category.Slug = request.Slug.Trim().ToLowerInvariant();
        if (Enum.TryParse<PetSpecies>(request.Species, true, out var sp))
            category.Species = sp;
        category.ReturnWindowDays = request.ReturnWindowDays ?? category.ReturnWindowDays;
        if (request.IsConsumable.HasValue)
            category.IsConsumable = request.IsConsumable.Value;
        category.CommissionRateBpsOverride = request.CommissionRateBpsOverride;
        category.SortOrder = request.SortOrder;
        category.IsActive = request.IsActive;

        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new CategoryTreeDto(category.Id, category.Name, category.Slug, request.Description, category.ReturnWindowDays, category.SortOrder, request.IconUrl, new()));
    }

    public async Task<Results<NoContent, NotFound>> DeleteCategory(
        int id,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var category = await context.Categories.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (category is null)
            return TypedResults.NotFound();

        category.IsActive = false;
        await context.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }
}

public class AdminBrandsEndpoints : EndpointGroupBase
{
    public override string GroupName => "admin/brands";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization(Policies.SectorConfigure);
        groupBuilder.MapPost(CreateBrand, "");
        groupBuilder.MapPut(UpdateBrand, "{id:int}");
        groupBuilder.MapDelete(DeleteBrand, "{id:int}");
    }

    public async Task<Results<Created<BrandDto>, BadRequest<string>>> CreateBrand(
        UpsertBrandRequest request,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var brand = new Brand
        {
            Name = request.Name.Trim(),
            Slug = request.Slug.Trim().ToLowerInvariant(),
            LogoUrl = request.LogoUrl?.Trim(),
            IsVerified = request.IsVerified
        };

        context.Brands.Add(brand);
        await context.SaveChangesAsync(ct);

        var dto = new BrandDto(brand.Id, brand.Name, brand.Slug, brand.LogoUrl, brand.IsVerified);
        return TypedResults.Created($"/api/brands/{brand.Slug}", dto);
    }

    public async Task<Results<Ok<BrandDto>, NotFound>> UpdateBrand(
        int id,
        UpsertBrandRequest request,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var brand = await context.Brands.FirstOrDefaultAsync(b => b.Id == id, ct);
        if (brand is null)
            return TypedResults.NotFound();

        brand.Name = request.Name.Trim();
        brand.Slug = request.Slug.Trim().ToLowerInvariant();
        brand.LogoUrl = request.LogoUrl?.Trim();
        brand.IsVerified = request.IsVerified;

        await context.SaveChangesAsync(ct);
        return TypedResults.Ok(new BrandDto(brand.Id, brand.Name, brand.Slug, brand.LogoUrl, brand.IsVerified));
    }

    public async Task<Results<NoContent, NotFound>> DeleteBrand(
        int id,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var brand = await context.Brands.FirstOrDefaultAsync(b => b.Id == id, ct);
        if (brand is null)
            return TypedResults.NotFound();

        context.Brands.Remove(brand);
        await context.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }
}

public record CategoryTreeDto(
    int Id,
    string Name,
    string Slug,
    string? Description,
    int ReturnWindowDays,
    int SortOrder,
    string? IconUrl,
    List<CategoryTreeDto> Children);

public record BrandDto(int Id, string Name, string Slug, string? LogoUrl, bool IsVerified);

public record UpsertCategoryRequest(
    int? SectorId,
    int? ParentId,
    string Name,
    string Slug,
    string? Description,
    int? ReturnWindowDays,
    int SortOrder = 0,
    bool IsActive = true,
    string? IconUrl = null,
    string? Species = null,
    bool? IsConsumable = null,
    int? CommissionRateBpsOverride = null);

public record UpsertBrandRequest(
    int? SectorId,
    string Name,
    string Slug,
    string? LogoUrl = null,
    bool IsVerified = false);
