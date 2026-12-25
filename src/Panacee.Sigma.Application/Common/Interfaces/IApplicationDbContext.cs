using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<UserDetail> UserDetails { get; }

    DbSet<CompanyDetail> CompanyDetails { get; }
    DbSet<CompanyMember> CompanyMembers { get; }

    DbSet<ProfileView> ProfileViews { get; }

    DbSet<Report> Reports { get; }

    DbSet<RolePermission> RolePermissions { get; }

    DbSet<FeatureFlag> FeatureFlags { get; }

    DbSet<AuditLog> AuditLogs { get; }

    DbSet<UserPreference> UserPreferences { get; }

    DbSet<UserInterest> UserInterests { get; }

    DbSet<UserSession> UserSessions { get; }

    DbSet<Sector> Sectors { get; }

    DbSet<Category> Categories { get; }

    DbSet<Brand> Brands { get; }

    DbSet<SellerProfile> SellerProfiles { get; }

    DbSet<SellerPickupAddress> SellerPickupAddresses { get; }

    DbSet<SellerKycDocument> SellerKycDocuments { get; }

    DbSet<SellerStatusHistory> SellerStatusHistories { get; }

    DbSet<Product> Products { get; }

    DbSet<ProductVariant> ProductVariants { get; }

    DbSet<ProductMedia> ProductMedia { get; }

    DbSet<WishlistItem> WishlistItems { get; }

    DbSet<PetProfile> PetProfiles { get; }

    DbSet<UserAddress> UserAddresses { get; }

    DbSet<Coupon> Coupons { get; }

    DbSet<Order> Orders { get; }

    DbSet<SubOrder> SubOrders { get; }

    DbSet<SubOrderItem> SubOrderItems { get; }

    DbSet<SubOrderStatusHistory> SubOrderStatusHistories { get; }

    DbSet<ReturnRequest> ReturnRequests { get; }

    DbSet<ProductReview> ProductReviews { get; }

    DbSet<LedgerEntry> LedgerEntries { get; }

    DbSet<Settlement> Settlements { get; }

    DbSet<OutboxEvent> OutboxEvents { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
