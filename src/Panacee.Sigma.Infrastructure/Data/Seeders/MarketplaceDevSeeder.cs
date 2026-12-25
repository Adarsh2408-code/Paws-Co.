using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Infrastructure.Data.Seeders;

public static class MarketplaceDevSeeder
{
    public static async Task SeedAsync(ApplicationDbContext context, CancellationToken ct = default)
    {
        // Idempotent guard: skip if categories & products already exist
        if (await context.Categories.AnyAsync(ct) && await context.Products.AnyAsync(ct))
        {
            return;
        }

        // 1. Categories: 5 species roots + 15 subcategories
        var rootDefs = new (string Slug, string Name, PetSpecies Species, (string Slug, string Name, bool IsConsumable)[] Subs)[]
        {
            ("dog", "Dogs", PetSpecies.Dog, new[] { ("dog-food", "Dog Food", true), ("dog-treats", "Dog Treats", true), ("dog-toys", "Dog Toys", false) }),
            ("cat", "Cats", PetSpecies.Cat, new[] { ("cat-food", "Cat Food", true), ("cat-litter", "Cat Litter", true), ("cat-grooming", "Cat Grooming", false) }),
            ("bird", "Birds", PetSpecies.Bird, new[] { ("bird-seed", "Bird Seed", true), ("bird-cages", "Bird Cages", false), ("bird-toys", "Bird Toys", false) }),
            ("fish", "Fish", PetSpecies.Fish, new[] { ("aquarium-food", "Fish Food", true), ("aquarium-filters", "Aquarium Filters", false), ("aquarium-decor", "Aquarium Decor", false) }),
            ("small-pet", "Small Pets", PetSpecies.SmallPet, new[] { ("small-pet-hay", "Hay & Food", true), ("small-pet-bedding", "Bedding", true), ("small-pet-toys", "Chew Toys", false) })
        };

        var subCategories = new Dictionary<string, Category>();
        var order = 1;
        foreach (var (rSlug, rName, species, subs) in rootDefs)
        {
            var root = await context.Categories.FirstOrDefaultAsync(c => c.Slug == rSlug, ct);
            if (root is null)
            {
                root = new Category
                {
                    Slug = rSlug,
                    Name = rName,
                    Species = species,
                    ReturnWindowDays = 7,
                    SortOrder = order++,
                    IsActive = true
                };
                context.Categories.Add(root);
                await context.SaveChangesAsync(ct);
            }

            var subOrder = 1;
            foreach (var (sSlug, sName, isConsumable) in subs)
            {
                var sub = await context.Categories.FirstOrDefaultAsync(c => c.Slug == sSlug, ct);
                if (sub is null)
                {
                    sub = new Category
                    {
                        ParentCategoryId = root.Id,
                        Slug = sSlug,
                        Name = sName,
                        Species = species,
                        IsConsumable = isConsumable,
                        ReturnWindowDays = isConsumable ? 3 : 7,
                        SortOrder = subOrder++,
                        IsActive = true
                    };
                    context.Categories.Add(sub);
                    await context.SaveChangesAsync(ct);
                }
                subCategories[sSlug] = sub;
            }
        }

        // 2. 6 Brands
        var brandDefs = new[]
        {
            ("pawsco-essentials", "Paws-Co. Essentials"),
            ("royal-whiskers", "Royal Whiskers"),
            ("desi-hound", "Desi Hound"),
            ("feather-flock", "Feather Flock"),
            ("aqua-zen", "Aqua Zen"),
            ("tiny-paws", "Tiny Paws")
        };

        var brands = new Dictionary<string, Brand>();
        foreach (var (slug, name) in brandDefs)
        {
            var brand = await context.Brands.FirstOrDefaultAsync(b => b.Slug == slug, ct);
            if (brand is null)
            {
                brand = new Brand
                {
                    Slug = slug,
                    Name = name,
                    IsVerified = true
                };
                context.Brands.Add(brand);
                await context.SaveChangesAsync(ct);
            }
            brands[slug] = brand;
        }

        // 3. 2 Approved Sellers
        var seller1 = await EnsureSellerAsync(context, "seed-seller-1", "Paws & Tails Mumbai", "paws-tails-mumbai", "ABCDE1234F", "Mumbai", "Maharashtra", "400001", ct);
        var seller2 = await EnsureSellerAsync(context, "seed-seller-2", "Happy Critters Bengaluru", "happy-critters-blr", "FGHIJ5678K", "Bengaluru", "Karnataka", "560001", ct);

        // 4. 12 Multi-variant products
        if (!await context.Products.AnyAsync(ct))
        {
            var products = new[]
            {
                MakeProduct(seller1.Id, subCategories["dog-food"].Id, brands["desi-hound"].Id, "Adult Chicken & Rice Kibble", "adult-chicken-rice-kibble", PetSpecies.Dog, PetLifeStage.Adult, PetBreedSize.Medium, "high-protein", 4.6m, 128,
                    ("DH-CHK-1K", "1 kg", 44900, 52000, 40), ("DH-CHK-3K", "3 kg", 119900, 145000, 25)),
                MakeProduct(seller1.Id, subCategories["dog-food"].Id, brands["pawsco-essentials"].Id, "Puppy Starter Grain-Free Formula", "puppy-starter-grain-free", PetSpecies.Dog, PetLifeStage.PuppyKitten, PetBreedSize.AllSizes, "grain-free", 4.8m, 94,
                    ("PC-PUP-1K", "1 kg", 59900, 69900, 30), ("PC-PUP-2K", "2 kg", 109900, 129900, 18)),
                MakeProduct(seller1.Id, subCategories["dog-treats"].Id, brands["desi-hound"].Id, "Dehydrated Chicken Jerky Treats", "dehydrated-chicken-jerky", PetSpecies.Dog, PetLifeStage.AllStages, PetBreedSize.AllSizes, "single-ingredient,high-protein", 4.7m, 210,
                    ("DH-JRK-100", "100 g", 24900, 29900, 80), ("DH-JRK-250", "250 g", 54900, 65000, 50)),
                MakeProduct(seller2.Id, subCategories["dog-toys"].Id, brands["pawsco-essentials"].Id, "Indestructible Rope & Rubber Tug Toy", "rope-rubber-tug-toy", PetSpecies.Dog, PetLifeStage.AllStages, PetBreedSize.Large, null, 4.4m, 63,
                    ("PC-TUG-M", "Medium", 34900, 44900, 45), ("PC-TUG-L", "Large", 49900, 59900, 30)),
                MakeProduct(seller2.Id, subCategories["cat-food"].Id, brands["royal-whiskers"].Id, "Ocean Fish Adult Cat Wet Food", "ocean-fish-cat-wet-food", PetSpecies.Cat, PetLifeStage.Adult, PetBreedSize.AllSizes, "grain-free", 4.9m, 175,
                    ("RW-FISH-6", "Pack of 6", 39900, 45000, 60), ("RW-FISH-12", "Pack of 12", 74900, 89900, 35)),
                MakeProduct(seller2.Id, subCategories["cat-litter"].Id, brands["royal-whiskers"].Id, "Lavender Clumping Bentonite Litter", "lavender-clumping-litter", PetSpecies.Cat, PetLifeStage.AllStages, PetBreedSize.AllSizes, null, 4.5m, 112,
                    ("RW-LIT-5K", "5 kg", 49900, 59900, 40), ("RW-LIT-10K", "10 kg", 89900, 109900, 22)),
                MakeProduct(seller1.Id, subCategories["cat-grooming"].Id, brands["pawsco-essentials"].Id, "Gentle Deshedding Slicker Brush", "gentle-deshedding-slicker-brush", PetSpecies.Cat, PetLifeStage.AllStages, PetBreedSize.AllSizes, null, 4.6m, 51,
                    ("PC-BRS-S", "Standard", 29900, 39900, 55), ("PC-BRS-PRO", "Pro Self-Clean", 54900, 69900, 20)),
                MakeProduct(seller2.Id, subCategories["bird-seed"].Id, brands["feather-flock"].Id, "Nutri-Blend Budgie & Cockatiel Seed Mix", "budgie-cockatiel-seed-mix", PetSpecies.Bird, PetLifeStage.Adult, PetBreedSize.Small, "natural", 4.5m, 42,
                    ("FF-SED-500", "500 g", 19900, 25000, 70), ("FF-SED-1K", "1 kg", 34900, 42000, 40)),
                MakeProduct(seller2.Id, subCategories["bird-toys"].Id, brands["feather-flock"].Id, "Natural Wood Hanging Swing & Bell", "wood-hanging-swing-bell", PetSpecies.Bird, PetLifeStage.AllStages, PetBreedSize.Small, null, 4.3m, 28,
                    ("FF-SWG-S", "Small", 17900, 22900, 50), ("FF-SWG-L", "Large", 26900, 32900, 25)),
                MakeProduct(seller1.Id, subCategories["aquarium-food"].Id, brands["aqua-zen"].Id, "Tropical Colour-Enhancing Flake Food", "tropical-colour-flake-food", PetSpecies.Fish, PetLifeStage.AllStages, PetBreedSize.AllSizes, null, 4.7m, 89,
                    ("AZ-FLK-50", "50 g", 22900, 28000, 65), ("AZ-FLK-150", "150 g", 49900, 59900, 30)),
                MakeProduct(seller1.Id, subCategories["aquarium-filters"].Id, brands["aqua-zen"].Id, "WhisperFlow Internal Sponge Filter", "whisperflow-sponge-filter", PetSpecies.Fish, PetLifeStage.AllStages, PetBreedSize.AllSizes, null, 4.6m, 37,
                    ("AZ-FLT-10", "Up to 40L", 44900, 55000, 35), ("AZ-FLT-25", "Up to 100L", 79900, 99900, 18)),
                MakeProduct(seller2.Id, subCategories["small-pet-hay"].Id, brands["tiny-paws"].Id, "Sun-Dried Timothy Hay for Rabbits & Guinea Pigs", "sun-dried-timothy-hay", PetSpecies.SmallPet, PetLifeStage.AllStages, PetBreedSize.AllSizes, "natural,high-fiber", 4.8m, 76,
                    ("TP-HAY-500", "500 g", 29900, 36000, 45), ("TP-HAY-1K", "1 kg", 52900, 65000, 25))
            };

            context.Products.AddRange(products);
            await context.SaveChangesAsync(ct);
        }

        // 5. Sample buyer with 1 PetProfile & 1 UserAddress
        const string buyerId = "seed-buyer-1";
        if (!await context.PetProfiles.AnyAsync(p => p.UserId == buyerId, ct))
        {
            context.PetProfiles.Add(new PetProfile
            {
                UserId = buyerId,
                Name = "Milo",
                Species = PetSpecies.Dog,
                BreedSize = PetBreedSize.Medium,
                LifeStage = PetLifeStage.Adult,
                Breed = "Indian Pariah",
                WeightGrams = 14500,
                DietaryTagsCsv = "high-protein"
            });
        }

        if (!await context.UserAddresses.AnyAsync(a => a.UserId == buyerId, ct))
        {
            context.UserAddresses.Add(new UserAddress
            {
                UserId = buyerId,
                Label = "Home",
                RecipientName = "Aarav Sharma",
                PhoneNumber = "9876543210",
                Line1 = "42 Indiranagar 100 Feet Road",
                City = "Bengaluru",
                State = "Karnataka",
                Pincode = "560038",
                IsDefault = true
            });
        }

        // 6. 2 Coupons
        var now = DateTimeOffset.UtcNow;
        if (!await context.Coupons.AnyAsync(c => c.Code == "PAWS10", ct))
        {
            context.Coupons.Add(new Coupon
            {
                Code = "PAWS10",
                DiscountType = CouponDiscountType.PercentBps,
                Value = 1000, // 10% in bps
                MinOrderPaise = 49900,
                MaxDiscountPaise = 50000,
                ValidFrom = now.AddDays(-1),
                ValidTo = now.AddYears(1),
                IsActive = true
            });
        }

        if (!await context.Coupons.AnyAsync(c => c.Code == "WELCOME150", ct))
        {
            context.Coupons.Add(new Coupon
            {
                Code = "WELCOME150",
                DiscountType = CouponDiscountType.FlatPaise,
                Value = 15000,
                MinOrderPaise = 99900,
                ValidFrom = now.AddDays(-1),
                ValidTo = now.AddYears(1),
                IsActive = true
            });
        }

        await context.SaveChangesAsync(ct);
    }

    private static async Task<SellerProfile> EnsureSellerAsync(
        ApplicationDbContext context,
        string userId,
        string storeName,
        string slug,
        string pan,
        string city,
        string state,
        string pincode,
        CancellationToken ct)
    {
        var seller = await context.SellerProfiles.FirstOrDefaultAsync(s => s.Slug == slug, ct);
        if (seller is not null)
            return seller;

        seller = new SellerProfile
        {
            UserId = userId,
            StoreName = storeName,
            Slug = slug,
            Pan = pan,
            PickupAddressJson = JsonSerializer.Serialize(new
            {
                label = "Main Warehouse",
                contactName = storeName,
                phone = "9000000000",
                line1 = $"12 Commercial Street, {city}",
                city,
                state,
                pincode
            }),
            KycStatus = KycStatus.Approved,
            ApprovedAt = DateTimeOffset.UtcNow
        };
        context.SellerProfiles.Add(seller);
        await context.SaveChangesAsync(ct);
        return seller;
    }

    private static Product MakeProduct(
        int sellerId,
        int categoryId,
        int brandId,
        string title,
        string slug,
        PetSpecies species,
        PetLifeStage lifeStage,
        PetBreedSize breedSize,
        string? dietaryTagsCsv,
        decimal avgRating,
        int reviewCount,
        params (string Sku, string Label, long PricePaise, long MrpPaise, int Stock)[] variants)
    {
        var product = new Product
        {
            SellerProfileId = sellerId,
            CategoryId = categoryId,
            BrandId = brandId,
            Title = title,
            Slug = slug,
            Description = $"{title} — thoughtfully crafted for Indian pet parents.",
            Species = species,
            LifeStage = lifeStage,
            BreedSize = breedSize,
            DietaryTagsCsv = dietaryTagsCsv,
            Status = ProductStatus.Active,
            MinPricePaise = variants.Min(v => v.PricePaise),
            AverageRating = avgRating,
            ReviewCount = reviewCount
        };

        foreach (var (sku, label, price, mrp, stock) in variants)
        {
            product.Variants.Add(new ProductVariant
            {
                Sku = sku,
                Label = label,
                PricePaise = price,
                MrpPaise = mrp,
                StockQuantity = stock,
                IsActive = true
            });
        }

        var placeholderUrl = $"https://placehold.co/600x600/F7F5ED/252E36.webp?text={Uri.EscapeDataString(title)}";
        product.Media.Add(new ProductMedia
        {
            StorageKey = $"seed/{slug}/hero.webp",
            OriginalUrl = placeholderUrl,
            ThumbUrl = placeholderUrl,
            CardUrl = placeholderUrl,
            FullUrl = placeholderUrl,
            MediaType = ProductMediaType.Image,
            ProcessingStatus = MediaProcessingStatus.Ready,
            SortOrder = 0
        });

        return product;
    }
}
