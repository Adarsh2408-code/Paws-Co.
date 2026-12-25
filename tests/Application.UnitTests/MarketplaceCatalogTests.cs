using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Moq;
using NUnit.Framework;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Infrastructure.Data;
using Panacee.Sigma.Infrastructure.Data.Seeders;
using Panacee.Sigma.Infrastructure.Services.Search;
using Panacee.Sigma.Web.Endpoints;

namespace Panacee.Sigma.Application.UnitTests;

public class MarketplaceCatalogTests
{
    private ApplicationDbContext CreateDbContext(out SqliteConnection connection)
    {
        connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite(connection)
            .Options;
        var db = new ApplicationDbContext(options);
        db.Database.EnsureCreated();
        return db;
    }

    private static IUser MockUser(string userId)
    {
        var mock = new Mock<IUser>();
        mock.Setup(u => u.Id).Returns(userId);
        return mock.Object;
    }

    [Test]
    public async Task CatalogSearch_FiltersSortsAndSyncsMinPricePaise()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);
        // Run seeder twice to verify idempotency
        await MarketplaceDevSeeder.SeedAsync(db);

        Assert.That(await db.Products.CountAsync(), Is.EqualTo(12));
        Assert.That(await db.Categories.CountAsync(), Is.EqualTo(20)); // 5 roots + 15 subs
        Assert.That(await db.Brands.CountAsync(), Is.EqualTo(6));
        Assert.That(await db.Coupons.CountAsync(), Is.EqualTo(2));

        var search = new EfCatalogSearchService(db);
        var dogFood = await search.SearchAsync(new CatalogSearchQuery(
            Species: PetSpecies.Dog,
            Sort: "price_asc",
            Page: 1,
            PageSize: 10));

        Assert.That(dogFood.Items.Count, Is.GreaterThanOrEqualTo(3));
        Assert.That(dogFood.Items.Select(i => i.MinPricePaise), Is.Ordered.Ascending);

        // Verify MinPricePaise recalculation
        var product = await db.Products.Include(p => p.Variants).FirstAsync();
        product.Variants.Add(new ProductVariant
        {
            ProductId = product.Id,
            Sku = "TEST-CHEAP",
            Label = "Trial 100g",
            PricePaise = 9900,
            StockQuantity = 5,
            IsActive = true
        });
        SellerProductsEndpoints.RecalculateMinPrice(product);
        Assert.That(product.MinPricePaise, Is.EqualTo(9900));
    }

    [Test]
    public async Task SellerA_CannotModify_SellerB_Product_ReturnsForbid()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);

        var seller1 = await db.SellerProfiles.FirstAsync(s => s.UserId == "seed-seller-1");
        var seller2Product = await db.Products.FirstAsync(p => p.SellerProfileId != seller1.Id);

        var endpoints = new SellerProductsEndpoints();
        var result = await endpoints.UpdateProductStatus(
            seller2Product.Id,
            new UpdateProductStatusRequest("Archived"),
            db,
            MockUser("seed-seller-1"),
            CancellationToken.None);

        Assert.That(result.Result, Is.TypeOf<ForbidHttpResult>());
    }

    [Test]
    public async Task UnapprovedSeller_CannotPublishProducts_ReturnsForbid()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);

        db.SellerProfiles.Add(new SellerProfile
        {
            UserId = "pending-seller",
            StoreName = "Pending Store",
            Slug = "pending-store",
            KycStatus = KycStatus.Submitted
        });
        await db.SaveChangesAsync();

        var cat = await db.Categories.FirstAsync(c => c.ParentCategoryId != null);
        var endpoints = new SellerProductsEndpoints();
        var result = await endpoints.CreateProduct(
            new CreateSellerProductRequest("Test Item", cat.Id, null, null, "dog", "adult", "all", null),
            db,
            MockUser("pending-seller"),
            CancellationToken.None);

        Assert.That(result.Result, Is.TypeOf<ForbidHttpResult>());
    }

    [Test]
    public async Task PetProfile_And_Wishlist_AreIsolatedByOwner()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);

        var petEndpoints = new PetProfilesEndpoints();
        var created = await petEndpoints.CreatePet(
            new UpsertPetProfileRequest("Bruno", "dog", "Beagle", 12, 10000, "adult", null),
            db,
            MockUser("user-a"),
            CancellationToken.None);
        var petId = ((Created<PetProfileDto>)created.Result).Value!.Id;

        var forbiddenUpdate = await petEndpoints.UpdatePet(
            petId,
            new UpsertPetProfileRequest("Hacked", "cat", null, null, null, null, null),
            db,
            MockUser("user-b"),
            CancellationToken.None);
        Assert.That(forbiddenUpdate.Result, Is.TypeOf<ForbidHttpResult>());

        var product = await db.Products.FirstAsync();
        var wishlistEndpoints = new WishlistEndpoints();
        await wishlistEndpoints.ToggleWishlist(new ToggleWishlistRequest(product.Id), db, MockUser("user-a"), CancellationToken.None);

        var userBWishlist = await wishlistEndpoints.GetWishlist(db, MockUser("user-b"), CancellationToken.None);
        var userBItems = ((Ok<List<WishlistItemDto>>)userBWishlist.Result).Value!;
        Assert.That(userBItems, Is.Empty);
    }
}
