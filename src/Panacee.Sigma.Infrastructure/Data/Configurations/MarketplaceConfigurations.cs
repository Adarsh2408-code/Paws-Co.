using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class SellerProfileConfiguration : IEntityTypeConfiguration<SellerProfile>
{
    public void Configure(EntityTypeBuilder<SellerProfile> builder)
    {
        builder.HasIndex(s => s.UserId).IsUnique();
        builder.HasIndex(s => s.Slug).IsUnique();
        builder.Property(s => s.StoreName).HasMaxLength(160).IsRequired();
        builder.Property(s => s.Slug).HasMaxLength(160).IsRequired();
        builder.Property(s => s.Pan).HasMaxLength(20).IsRequired();
        builder.Property(s => s.Gstin).HasMaxLength(20);
    }
}

public class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.HasIndex(c => c.Slug).IsUnique();
        builder.Property(c => c.Name).HasMaxLength(120).IsRequired();
        builder.Property(c => c.Slug).HasMaxLength(120).IsRequired();
        builder.HasOne(c => c.ParentCategory)
            .WithMany(c => c.SubCategories)
            .HasForeignKey(c => c.ParentCategoryId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
    public void Configure(EntityTypeBuilder<Brand> builder)
    {
        builder.HasIndex(b => b.Slug).IsUnique();
        builder.Property(b => b.Name).HasMaxLength(120).IsRequired();
        builder.Property(b => b.Slug).HasMaxLength(120).IsRequired();
    }
}

public class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.HasIndex(p => p.Slug).IsUnique();
        builder.HasIndex(p => new { p.Status, p.Species, p.CategoryId, p.MinPricePaise });
        builder.Property(p => p.Title).HasMaxLength(240).IsRequired();
        builder.Property(p => p.Slug).HasMaxLength(240).IsRequired();
        builder.Property(p => p.AverageRating).HasPrecision(3, 2);

        builder.HasOne(p => p.SellerProfile)
            .WithMany(s => s.Products)
            .HasForeignKey(p => p.SellerProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(p => p.Category)
            .WithMany(c => c.Products)
            .HasForeignKey(p => p.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(p => p.Brand)
            .WithMany(b => b.Products)
            .HasForeignKey(p => p.BrandId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public class ProductVariantConfiguration : IEntityTypeConfiguration<ProductVariant>
{
    public void Configure(EntityTypeBuilder<ProductVariant> builder)
    {
        builder.HasIndex(v => v.Sku).IsUnique();
        builder.Property(v => v.Sku).HasMaxLength(80).IsRequired();
        builder.Property(v => v.Label).HasMaxLength(120).IsRequired();
        builder.Property(v => v.RowVersion).IsConcurrencyToken();

        builder.ToTable(t =>
        {
            t.HasCheckConstraint("CK_ProductVariant_StockQuantity_NonNegative", "\"StockQuantity\" >= 0");
        });

        builder.HasOne(v => v.Product)
            .WithMany(p => p.Variants)
            .HasForeignKey(v => v.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class ProductMediaConfiguration : IEntityTypeConfiguration<ProductMedia>
{
    public void Configure(EntityTypeBuilder<ProductMedia> builder)
    {
        builder.HasOne(m => m.Product)
            .WithMany(p => p.Media)
            .HasForeignKey(m => m.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(m => m.Variant)
            .WithMany()
            .HasForeignKey(m => m.VariantId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}

public class WishlistItemConfiguration : IEntityTypeConfiguration<WishlistItem>
{
    public void Configure(EntityTypeBuilder<WishlistItem> builder)
    {
        builder.HasIndex(w => new { w.UserId, w.ProductId }).IsUnique();
    }
}

public class CartConfiguration : IEntityTypeConfiguration<Cart>
{
    public void Configure(EntityTypeBuilder<Cart> builder)
    {
        builder.HasIndex(c => c.UserId).IsUnique();
    }
}

public class CartItemConfiguration : IEntityTypeConfiguration<CartItem>
{
    public void Configure(EntityTypeBuilder<CartItem> builder)
    {
        builder.HasIndex(ci => new { ci.CartId, ci.ProductVariantId }).IsUnique();
    }
}

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> builder)
    {
        builder.HasIndex(o => o.OrderNumber).IsUnique();
        builder.HasIndex(o => o.IdempotencyKey).IsUnique();
        builder.Property(o => o.OrderNumber).HasMaxLength(64).IsRequired();
        builder.Property(o => o.IdempotencyKey).HasMaxLength(128).IsRequired();
    }
}

public class SubOrderConfiguration : IEntityTypeConfiguration<SubOrder>
{
    public void Configure(EntityTypeBuilder<SubOrder> builder)
    {
        builder.HasIndex(so => so.SubOrderNumber).IsUnique();
        builder.Property(so => so.SubOrderNumber).HasMaxLength(64).IsRequired();

        builder.HasOne(so => so.Order)
            .WithMany(o => o.SubOrders)
            .HasForeignKey(so => so.OrderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(so => so.SellerProfile)
            .WithMany(s => s.SubOrders)
            .HasForeignKey(so => so.SellerProfileId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> builder)
    {
        builder.HasOne(oi => oi.SubOrder)
            .WithMany(so => so.Items)
            .HasForeignKey(oi => oi.SubOrderId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(oi => oi.Product)
            .WithMany()
            .HasForeignKey(oi => oi.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(oi => oi.ProductVariant)
            .WithMany()
            .HasForeignKey(oi => oi.ProductVariantId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.Property(p => p.Currency).HasMaxLength(8).IsRequired();
        builder.HasOne(p => p.Order)
            .WithMany(o => o.Payments)
            .HasForeignKey(p => p.OrderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class WebhookEventConfiguration : IEntityTypeConfiguration<WebhookEvent>
{
    public void Configure(EntityTypeBuilder<WebhookEvent> builder)
    {
        builder.HasIndex(w => w.ExternalEventId).IsUnique();
        builder.Property(w => w.ExternalEventId).HasMaxLength(160).IsRequired();
    }
}

public class ShipmentConfiguration : IEntityTypeConfiguration<Shipment>
{
    public void Configure(EntityTypeBuilder<Shipment> builder)
    {
        builder.HasOne(s => s.SubOrder)
            .WithMany(so => so.Shipments)
            .HasForeignKey(s => s.SubOrderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class ReturnRequestConfiguration : IEntityTypeConfiguration<ReturnRequest>
{
    public void Configure(EntityTypeBuilder<ReturnRequest> builder)
    {
        builder.HasOne(r => r.SubOrder)
            .WithMany(so => so.ReturnRequests)
            .HasForeignKey(r => r.SubOrderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class SubOrderStatusHistoryConfiguration : IEntityTypeConfiguration<SubOrderStatusHistory>
{
    public void Configure(EntityTypeBuilder<SubOrderStatusHistory> builder)
    {
        builder.HasOne(h => h.SubOrder)
            .WithMany(so => so.StatusHistory)
            .HasForeignKey(h => h.SubOrderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class LedgerEntryConfiguration : IEntityTypeConfiguration<LedgerEntry>
{
    public void Configure(EntityTypeBuilder<LedgerEntry> builder)
    {
        builder.HasIndex(l => l.TransactionGroupId);
        builder.ToTable(t =>
        {
            t.HasCheckConstraint("CK_LedgerEntry_AmountPaise_Positive", "\"AmountPaise\" > 0");
        });

        builder.HasOne(l => l.Settlement)
            .WithMany(s => s.LedgerEntries)
            .HasForeignKey(l => l.SettlementId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class SettlementConfiguration : IEntityTypeConfiguration<Settlement>
{
    public void Configure(EntityTypeBuilder<Settlement> builder)
    {
        builder.HasOne(s => s.SellerProfile)
            .WithMany(sp => sp.Settlements)
            .HasForeignKey(s => s.SellerProfileId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class ProductReviewConfiguration : IEntityTypeConfiguration<ProductReview>
{
    public void Configure(EntityTypeBuilder<ProductReview> builder)
    {
        builder.HasIndex(r => new { r.BuyerUserId, r.ProductId }).IsUnique();
        builder.ToTable(t =>
        {
            t.HasCheckConstraint("CK_ProductReview_Rating_Range", "\"Rating\" BETWEEN 1 AND 5");
        });

        builder.HasOne(r => r.Product)
            .WithMany(p => p.Reviews)
            .HasForeignKey(r => r.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(r => r.SubOrder)
            .WithMany()
            .HasForeignKey(r => r.SubOrderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class CouponConfiguration : IEntityTypeConfiguration<Coupon>
{
    public void Configure(EntityTypeBuilder<Coupon> builder)
    {
        builder.HasIndex(c => c.Code).IsUnique();
        builder.Property(c => c.Code).HasMaxLength(64).IsRequired();
    }
}
