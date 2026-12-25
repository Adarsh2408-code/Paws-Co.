using System.Reflection;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Infrastructure.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>, IApplicationDbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<UserDetail> UserDetails => Set<UserDetail>();

    public DbSet<CompanyDetail> CompanyDetails => Set<CompanyDetail>();
    public DbSet<CompanyMember> CompanyMembers => Set<CompanyMember>();

    public DbSet<ProfileView> ProfileViews => Set<ProfileView>();

    public DbSet<Report> Reports => Set<Report>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    public DbSet<FeatureFlag> FeatureFlags => Set<FeatureFlag>();

    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();

    public DbSet<UserInterest> UserInterests => Set<UserInterest>();

    public DbSet<UserSession> UserSessions => Set<UserSession>();

    // Marketplace
    public DbSet<SellerProfile> SellerProfiles => Set<SellerProfile>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
    public DbSet<ProductMedia> ProductMedias => Set<ProductMedia>();
    public DbSet<UserAddress> UserAddresses => Set<UserAddress>();
    public DbSet<PetProfile> PetProfiles => Set<PetProfile>();
    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<SubOrder> SubOrders => Set<SubOrder>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<WebhookEvent> WebhookEvents => Set<WebhookEvent>();
    public DbSet<Shipment> Shipments => Set<Shipment>();
    public DbSet<ReturnRequest> ReturnRequests => Set<ReturnRequest>();
    public DbSet<SubOrderStatusHistory> SubOrderStatusHistories => Set<SubOrderStatusHistory>();
    public DbSet<LedgerEntry> LedgerEntries => Set<LedgerEntry>();
    public DbSet<Settlement> Settlements => Set<Settlement>();
    public DbSet<OutboxEvent> OutboxEvents => Set<OutboxEvent>();
    public DbSet<ProductReview> ProductReviews => Set<ProductReview>();
    public DbSet<Coupon> Coupons => Set<Coupon>();

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        if (Database.ProviderName != null &&
            Database.ProviderName.Contains("Sqlite", StringComparison.OrdinalIgnoreCase))
        {
            foreach (var entry in ChangeTracker.Entries<ProductVariant>())
            {
                if (entry.State == EntityState.Modified)
                {
                    entry.Property(v => v.RowVersion).OriginalValue = entry.Entity.RowVersion;
                    entry.Entity.RowVersion += 1;
                }
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }
}
