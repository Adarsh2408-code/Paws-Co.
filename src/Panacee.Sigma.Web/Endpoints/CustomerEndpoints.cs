using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Web.Endpoints;

public class WishlistEndpoints : EndpointGroupBase
{
    public override string GroupName => "wishlist";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(GetWishlist, "");
        groupBuilder.MapPost(ToggleWishlist, "");
        groupBuilder.MapDelete(RemoveFromWishlist, "{productId:int}");
    }

    public async Task<Results<Ok<List<WishlistItemDto>>, UnauthorizedHttpResult>> GetWishlist(
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var items = await context.WishlistItems
            .AsNoTracking()
            .Where(w => w.UserId == currentUser.Id)
            .OrderByDescending(w => w.Id)
            .Select(w => new WishlistItemDto(
                w.Id,
                w.ProductId,
                w.Product.Title,
                w.Product.Slug,
                w.Product.MinPricePaise))
            .ToListAsync(ct);

        return TypedResults.Ok(items);
    }

    public async Task<Results<Ok<WishlistToggleResult>, NotFound, UnauthorizedHttpResult>> ToggleWishlist(
        ToggleWishlistRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var exists = await context.Products.AnyAsync(p => p.Id == request.ProductId, ct);
        if (!exists)
            return TypedResults.NotFound();

        var existing = await context.WishlistItems
            .FirstOrDefaultAsync(w => w.UserId == currentUser.Id && w.ProductId == request.ProductId, ct);

        if (existing is not null)
        {
            context.WishlistItems.Remove(existing);
            await context.SaveChangesAsync(ct);
            return TypedResults.Ok(new WishlistToggleResult(request.ProductId, false));
        }

        context.WishlistItems.Add(new WishlistItem
        {
            UserId = currentUser.Id,
            ProductId = request.ProductId
        });
        await context.SaveChangesAsync(ct);
        return TypedResults.Ok(new WishlistToggleResult(request.ProductId, true));
    }

    public async Task<Results<NoContent, NotFound, UnauthorizedHttpResult>> RemoveFromWishlist(
        int productId,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var existing = await context.WishlistItems
            .FirstOrDefaultAsync(w => w.UserId == currentUser.Id && w.ProductId == productId, ct);

        if (existing is null)
            return TypedResults.NotFound();

        context.WishlistItems.Remove(existing);
        await context.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }
}

public class PetProfilesEndpoints : EndpointGroupBase
{
    public override string GroupName => "pet-profiles";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(GetMyPets, "");
        groupBuilder.MapPost(CreatePet, "");
        groupBuilder.MapPut(UpdatePet, "{id:int}");
        groupBuilder.MapDelete(DeletePet, "{id:int}");
    }

    public async Task<Results<Ok<List<PetProfileDto>>, UnauthorizedHttpResult>> GetMyPets(
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var pets = await context.PetProfiles
            .AsNoTracking()
            .Where(p => p.UserId == currentUser.Id)
            .OrderBy(p => p.Name)
            .Select(p => new PetProfileDto(p.Id, p.Name, p.Species, p.Breed, p.AgeMonths, p.WeightGrams, p.LifeStage, p.Notes))
            .ToListAsync(ct);

        return TypedResults.Ok(pets);
    }

    public async Task<Results<Created<PetProfileDto>, UnauthorizedHttpResult>> CreatePet(
        UpsertPetProfileRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var pet = new PetProfile
        {
            UserId = currentUser.Id,
            Name = request.Name.Trim(),
            Species = request.Species.Trim().ToLowerInvariant(),
            Breed = request.Breed?.Trim(),
            AgeMonths = request.AgeMonths,
            WeightGrams = request.WeightGrams,
            LifeStage = request.LifeStage?.Trim().ToLowerInvariant(),
            Notes = request.Notes?.Trim()
        };

        context.PetProfiles.Add(pet);
        await context.SaveChangesAsync(ct);

        var dto = new PetProfileDto(pet.Id, pet.Name, pet.Species, pet.Breed, pet.AgeMonths, pet.WeightGrams, pet.LifeStage, pet.Notes);
        return TypedResults.Created($"/api/pet-profiles/{pet.Id}", dto);
    }

    public async Task<Results<Ok<PetProfileDto>, NotFound, ForbidHttpResult, UnauthorizedHttpResult>> UpdatePet(
        int id,
        UpsertPetProfileRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var pet = await context.PetProfiles.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (pet is null)
            return TypedResults.NotFound();

        if (pet.UserId != currentUser.Id)
            return TypedResults.Forbid();

        pet.Name = request.Name.Trim();
        pet.Species = request.Species.Trim().ToLowerInvariant();
        pet.Breed = request.Breed?.Trim();
        pet.AgeMonths = request.AgeMonths;
        pet.WeightGrams = request.WeightGrams;
        pet.LifeStage = request.LifeStage?.Trim().ToLowerInvariant();
        pet.Notes = request.Notes?.Trim();

        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(new PetProfileDto(pet.Id, pet.Name, pet.Species, pet.Breed, pet.AgeMonths, pet.WeightGrams, pet.LifeStage, pet.Notes));
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult, UnauthorizedHttpResult>> DeletePet(
        int id,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var pet = await context.PetProfiles.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (pet is null)
            return TypedResults.NotFound();

        if (pet.UserId != currentUser.Id)
            return TypedResults.Forbid();

        context.PetProfiles.Remove(pet);
        await context.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }
}

public record WishlistItemDto(int Id, int ProductId, string Title, string Slug, long MinPricePaise);
public record ToggleWishlistRequest(int ProductId);
public record WishlistToggleResult(int ProductId, bool IsWishlisted);

public record PetProfileDto(int Id, string Name, string Species, string? Breed, int? AgeMonths, int? WeightGrams, string? LifeStage, string? Notes);
public record UpsertPetProfileRequest(string Name, string Species, string? Breed, int? AgeMonths, int? WeightGrams, string? LifeStage, string? Notes);
