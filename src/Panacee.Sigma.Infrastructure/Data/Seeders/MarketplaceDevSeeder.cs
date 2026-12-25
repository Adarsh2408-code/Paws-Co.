using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Infrastructure.Data.Seeders;

public static class MarketplaceDevSeeder
{
    public static async Task SeedAsync(ApplicationDbContext context, CancellationToken ct = default)
    {
        // Idempotent guard: skip if sector & products already exist
        if (await context.Sectors.AnyAsync(s => s.Code == "pet-care", ct) &&
            await context.Products.AnyAsync(ct))
        {
            return;
        }

        // 1. Sector
        var sector = await context.Sectors.FirstOrDefaultAsync(s => s.Code == "pet-care", ct);
        if (sector is null)
        {
            sector = new Sector
            {
                Code = "pet-care",
                DisplayName = "Pet Care",
                Description = "Vertical pet-care marketplace for India",
                DefaultReturnWindowDays = 7,
                CodEnabled = true,
                CodMaxOrderValuePaise = 300000, // ₹3,000 COD cap
                IsActive = true,
                Currency = "INR"
            };
            context.Sectors.Add(sector);
            await context.SaveChangesAsync(ct);
        }

        // 2. Categories: 5 species roots + 15 subcategories
        var rootDefs = new (string Slug, string Name, (string Slug, string Name)[] Subs)[]
        {
            ("dog", "Dogs", new[] { ("dog-food", "Dog Food"), ("dog-treats", "Dog Treats"), ("dog-toys", "Dog Toys") }),
            ("cat", "Cats", new[] { ("cat-food", "Cat Food"), ("cat-litter", "Cat Litter"), ("cat-grooming", "Cat Grooming") }),
            ("bird", "Birds", new[] { ("bird-seed", "Bird Seed"), ("bird-cages", "Bird Cages"), ("bird-toys", "Bird Toys") }),
            ("fish", "Fish", new[] { ("aquarium-food", "Fish Food"), ("aquarium-filters", "Aquarium Filters"), ("aquarium-decor", "Aquarium Decor") }),
            ("small-pet", "Small Pets", new[] { ("small-pet-hay", "Hay & Food"), ("small-pet-bedding", "Bedding"), ("small-pet-toys", "Chew Toys") })
        };

        var subCategories = new Dictionary<string, Category>();
        var order = 1;
        foreach (var (rSlug, rName, subs) in rootDefs)
        {
            var root = await context.Categories.FirstOrDefaultAsync(c => c.Slug == rSlug, ct);
            if (root is null)
            {
                root = new Category
                {
                    SectorId = sector.Id,
                    Slug = rSlug,
                    Name = rName,
                    ReturnWindowDays = 7,
                    SortOrder = order++,
                    IsActive = true
                };
                context.Categories.Add(root);
                await context.SaveChangesAsync(ct);
            }

            var subOrder = 1;
            foreach (var (sSlug, sName) in subs)
            {
                var sub = await context.Categories.FirstOrDefaultAsync(c => c.Slug == sSlug, ct);
                if (sub is null)
                {
                    sub = new Category
                    {
                        SectorId = sector.Id,
                        ParentId = root.Id,
                        Slug = sSlug,
                        Name = sName,
                        ReturnWindowDays = sSlug.Contains("food") || sSlug.Contains("treat") ? 3 : 7,
                        SortOrder = subOrder++,
                        IsActive = true
                    };
                    context.Categories.Add(sub);
                    await context.SaveChangesAsync(ct);
                }
                subCategories[sSlug] = sub;
            }
        }

        // 3. 6 Brands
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
                    SectorId = sector.Id,
                    Slug = slug,
                    Name = name,
                    IsVerified = true
                };
                context.Brands.Add(brand);
                await context.SaveChangesAsync(ct);
            }
            brands[slug] = brand;
        }

        // 4. 2 Approved Sellers
        var seller1 = await EnsureSellerAsync(context, "seed-seller-1", "Paws & Tails Mumbai", "paws-tails-mumbai", "ABCDE1234F", "Mumbai", "Maharashtra", "400001", ct);
        var seller2 = await EnsureSellerAsync(context, "seed-seller-2", "Happy Critters Bengaluru", "happy-critters-blr", "FGHIJ5678K", "Bengaluru", "Karnataka", "560001", ct);

        // 5. 12 Multi-variant products
        if (!await context.Products.AnyAsync(ct))
        {
            var products = new[]
            {
                MakeProduct(seller1.Id, subCategories["dog-food"].Id, brands["desi-hound"].Id, "Adult Chicken & Rice Kibble", "adult-chicken-rice-kibble", "dog", "adult", "medium", "high-protein", 4.6, 128,
                    ("DH-CHK-1K", "1 kg", 44900, 52000, 40), ("DH-CHK-3K", "3 kg", 119900, 145000, 25)),
                MakeProduct(seller1.Id, subCategories["dog-food"].Id, brands["pawsco-essentials"].Id, "Puppy Starter Grain-Free Formula", "puppy-starter-grain-free", "dog", "puppy", "all", "grain-free", 4.8, 94,
                    ("PC-PUP-1K", "1 kg", 59900, 69900, 30), ("PC-PUP-2K", "2 kg", 109900, 129900, 18)),
                MakeProduct(seller1.Id, subCategories["dog-treats"].Id, brands["desi-hound"].Id, "Dehydrated Chicken Jerky Treats", "dehydrated-chicken-jerky", "dog", "all", "all", "single-ingredient,high-protein", 4.7, 210,
                    ("DH-JRK-100", "100 g", 24900, 29900, 80), ("DH-JRK-250", "250 g", 54900, 65000, 50)),
                MakeProduct(seller2.Id, subCategories["dog-toys"].Id, brands["pawsco-essentials"].Id, "Indestructible Rope & Rubber Tug Toy", "rope-rubber-tug-toy", "dog", "all", "large", null, 4.4, 63,
                    ("PC-TUG-M", "Medium", 34900, 44900, 45), ("PC-TUG-L", "Large", 49900, 59900, 30)),
                MakeProduct(seller2.Id, subCategories["cat-food"].Id, brands["royal-whiskers"].Id, "Ocean Fish Adult Cat Wet Food", "ocean-fish-cat-wet-food", "cat", "adult", "all", "grain-free", 4.9, 175,
                    ("RW-FISH-6", "Pack of 6", 39900, 45000, 60), ("RW-FISH-12", "Pack of 12", 74900, 89900, 35)),
                MakeProduct(seller2.Id, subCategories["cat-litter"].Id, brands["royal-whiskers"].Id, "Lavender Clumping Bentonite Litter", "lavender-clumping-litter", "cat", "all", "all", null, 4.5, 112,
                    ("RW-LIT-5K", "5 kg", 49900, 59900, 40), ("RW-LIT-10K", "10 kg", 89900, 109900, 22)),
                MakeProduct(seller1.Id, subCategories["cat-grooming"].Id, brands["pawsco-essentials"].Id, "Gentle Deshedding Slicker Brush", "gentle-deshedding-slicker-brush", "cat", "all", "all", null, 4.6, 51,
                    ("PC-BRS-S", "Standard", 29900, 39900, 55), ("PC-BRS-PRO", "Pro Self-Clean", 54900, 69900, 20)),
                MakeProduct(seller2.Id, subCategories["bird-seed"].Id, brands["feather-flock"].Id, "Nutri-Blend Budgie & Cockatiel Seed Mix", "budgie-cockatiel-seed-mix", "bird", "adult", "small", "natural", 4.5, 42,
                    ("FF-SED-500", "500 g", 19900, 25000, 70), ("FF-SED-1K", "1 kg", 34900, 42000, 40)),
                MakeProduct(seller2.Id, subCategories["bird-toys"].Id, brands["feather-flock"].Id, "Natural Wood Hanging Swing & Bell", "wood-hanging-swing-bell", "bird", "all", "small", null, 4.3, 28,
                    ("FF-SWG-S", "Small", 17900, 22900, 50), ("FF-SWG-L", "Large", 26900, 32900, 25)),
                MakeProduct(seller1.Id, subCategories["aquarium-food"].Id, brands["aqua-zen"].Id, "Tropical Colour-Enhancing Flake Food", "tropical-colour-flake-food", "fish", "all", "all", null, 4.7, 89,
                    ("AZ-FLK-50", "50 g", 22900, 28000, 65), ("AZ-FLK-150", "150 g", 49900, 59900, 30)),
                MakeProduct(seller1.Id, subCategories["aquarium-filters"].Id, brands["aqua-zen"].Id, "WhisperFlow Internal Sponge Filter", "whisperflow-sponge-filter", "fish", "all", "all", null, 4.6, 37,
                    ("AZ-FLT-10", "Up to 40L", 44900, 55000, 35), ("AZ-FLT-25", "Up to 100L", 79900, 99900, 18)),
                MakeProduct(seller2.Id, subCategories["small-pet-hay"].Id, brands["tiny-paws"].Id, "Sun-Dried Timothy Hay for Rabbits & Guinea Pigs", "sun-dried-timothy-hay", "small-pet", "all", "all", "natural,high-fiber", 4.8, 76,
                    ("TP-HAY-500", "500 g", 29900, 36000, 45), ("TP-HAY-1K", "1 kg", 52900, 65000, 25))
            };

            context.Products.AddRange(products);
            await context.SaveChangesAsync(ct);
        }

        // 6. Sample buyer with 1 PetProfile & 1 UserAddress
        const string buyerId = "seed-buyer-1";
        if (!await context.PetProfiles.AnyAsync(p => p.UserId == buyerId, ct))
        {
            context.PetProfiles.Add(new PetProfile
            {
                UserId = buyerId,
                Name = "Milo",
                Species = "dog",
                Breed = "Indian Pariah",
                AgeMonths = 18,
                WeightGrams = 14500,
                LifeStage = "adult",
                Notes = "Loves chicken jerky treats."
            });
        }

        if (!await context.UserAddresses.AnyAsync(a => a.UserId == buyerId, ct))
        {
            context.UserAddresses.Add(new UserAddress
            {
                UserId = buyerId,
                Label = "Home",
                RecipientName = "Aarav Sharma",
                Phone = "9876543210",
                AddressLine1 = "42 Indiranagar 100 Feet Road",
                City = "Bengaluru",
                State = "Karnataka",
                Pincode = "560038",
                IsDefault = true
            });
        }

        // 7. 2 Coupons
        if (!await context.Coupons.AnyAsync(c => c.Code == "PAWS10", ct))
        {
            context.Coupons.Add(new Coupon
            {
                Code = "PAWS10",
                Description = "10% off on orders above ₹499",
                DiscountType = CouponDiscountType.Percent,
                DiscountValue = 10,
                MinOrderValuePaise = 49900,
                MaxDiscountPaise = 50000,
                IsActive = true
            });
        }

        if (!await context.Coupons.AnyAsync(c => c.Code == "WELCOME150", ct))
        {
            context.Coupons.Add(new Coupon
            {
                Code = "WELCOME150",
                Description = "₹150 off on your first order above ₹999",
                DiscountType = CouponDiscountType.FlatPaise,
                DiscountValue = 15000,
                MinOrderValuePaise = 99900,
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
            RegisteredAddress = $"{city}, {state} {pincode}",
            KycStatus = KycStatus.Approved,
            IsVerifiedBadge = true,
            AverageRating = 4.7,
            RatingCount = 120
        };
        seller.PickupAddresses.Add(new SellerPickupAddress
        {
            SellerId = 0,
            Label = "Main Warehouse",
            ContactName = storeName,
            Phone = "9000000000",
            AddressLine1 = $"12 Commercial Street, {city}",
            City = city,
            State = state,
            Pincode = pincode,
            IsDefault = true
        });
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
        string species,
        string lifeStage,
        string breedSize,
        string? dietaryTags,
        double avgRating,
        int ratingCount,
        params (string Sku, string Title, long PricePaise, long MrpPaise, int Stock)[] variants)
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
            DietaryTags = dietaryTags,
            Status = ProductStatus.Active,
            MinPricePaise = variants.Min(v => v.PricePaise),
            AverageRating = avgRating,
            RatingCount = ratingCount
        };

        foreach (var (sku, vTitle, price, mrp, stock) in variants)
        {
            product.Variants.Add(new ProductVariant
            {
                ProductId = 0,
                Sku = sku,
                Title = vTitle,
                PricePaise = price,
                MrpPaise = mrp,
                StockQuantity = stock,
                IsActive = true
            });
        }

        product.Media.Add(new ProductMedia
        {
            ProductId = 0,
            Url = $"https://placehold.co/600x600/F7F5ED/252E36.webp?text={Uri.EscapeDataString(title)}",
            AltText = title,
            SortOrder = 0,
            Status = MediaStatus.Ready
        });

        return product;
    }
}
