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

    // Marketplace
    DbSet<SellerProfile> SellerProfiles { get; }
    DbSet<Category> Categories { get; }
    DbSet<Brand> Brands { get; }
    DbSet<Product> Products { get; }
    DbSet<ProductVariant> ProductVariants { get; }
    DbSet<ProductMedia> ProductMedias { get; }
    DbSet<UserAddress> UserAddresses { get; }
    DbSet<PetProfile> PetProfiles { get; }
    DbSet<WishlistItem> WishlistItems { get; }
    DbSet<Cart> Carts { get; }
    DbSet<CartItem> CartItems { get; }
    DbSet<Order> Orders { get; }
    DbSet<SubOrder> SubOrders { get; }
    DbSet<OrderItem> OrderItems { get; }
    DbSet<Payment> Payments { get; }
    DbSet<WebhookEvent> WebhookEvents { get; }
    DbSet<Shipment> Shipments { get; }
    DbSet<ReturnRequest> ReturnRequests { get; }
    DbSet<SubOrderStatusHistory> SubOrderStatusHistories { get; }
    DbSet<LedgerEntry> LedgerEntries { get; }
    DbSet<Settlement> Settlements { get; }
    DbSet<OutboxEvent> OutboxEvents { get; }
    DbSet<ProductReview> ProductReviews { get; }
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
