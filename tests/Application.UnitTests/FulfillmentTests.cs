using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Moq;
using NUnit.Framework;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Domain.Services;
using Panacee.Sigma.Infrastructure.Data;
using Panacee.Sigma.Infrastructure.Data.Seeders;
using Panacee.Sigma.Infrastructure.Services.Outbox;
using Panacee.Sigma.Infrastructure.Services.Settlements;
using Panacee.Sigma.Infrastructure.Services.Shipping;
using Panacee.Sigma.Web.Endpoints;

namespace Panacee.Sigma.Application.UnitTests;

public class FulfillmentTests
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
    public void SubOrderStateMachine_EnforcesStrictTransitions()
    {
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.PendingConfirmation, SubOrderStatus.Confirmed), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Confirmed, SubOrderStatus.Packed), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Packed, SubOrderStatus.Shipped), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Shipped, SubOrderStatus.Delivered), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Delivered, SubOrderStatus.ReturnRequested), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.ReturnRequested, SubOrderStatus.Returned), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.ReturnRequested, SubOrderStatus.Delivered), Is.True);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Returned, SubOrderStatus.Refunded), Is.True);

        // Invalid transitions must be rejected
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.PendingConfirmation, SubOrderStatus.Shipped), Is.False);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Shipped, SubOrderStatus.Cancelled), Is.False);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Delivered, SubOrderStatus.Cancelled), Is.False);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Cancelled, SubOrderStatus.Confirmed), Is.False);
        Assert.That(SubOrderStateMachine.CanTransition(SubOrderStatus.Refunded, SubOrderStatus.Delivered), Is.False);
        Assert.Throws<InvalidOperationException>(() =>
            SubOrderStateMachine.EnsureValidTransition(SubOrderStatus.Shipped, SubOrderStatus.Cancelled));
    }

    [Test]
    public async Task VerifiedReview_BlockedBeforeDelivery_AllowedAfterDelivery_RecalculatesRating()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);

        var product = await db.Products.Include(p => p.Variants).FirstAsync();
        var variant = product.Variants.First();

        var order = new Order
        {
            BuyerUserId = "buyer-1",
            OrderNumber = "ORD-1",
            IdempotencyKey = "idem-1",
            PaymentMethod = PaymentMethod.Prepaid,
            PaymentStatus = PaymentStatus.Captured,
            TotalPaise = variant.PricePaise
        };
        var sub = new SubOrder
        {
            SubOrderNumber = "ORD-1-1",
            SellerProfileId = product.SellerProfileId,
            Status = SubOrderStatus.Shipped,
            SubtotalPaise = variant.PricePaise
        };
        sub.Items.Add(new OrderItem
        {
            ProductId = product.Id,
            ProductVariantId = variant.Id,
            ProductTitleSnapshot = product.Title,
            VariantLabelSnapshot = variant.Label,
            SkuSnapshot = variant.Sku,
            Quantity = 1,
            UnitPricePaise = variant.PricePaise,
            LineTotalPaise = variant.PricePaise
        });
        order.SubOrders.Add(sub);
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var reviews = new ProductReviewsEndpoints();
        var blocked = await reviews.CreateReview(
            product.Id, new CreateReviewRequest(5, "Great"), db, MockUser("buyer-1"), CancellationToken.None);
        Assert.That(blocked.Result, Is.TypeOf<ForbidHttpResult>());

        // Deliver order and retry
        sub.Status = SubOrderStatus.Delivered;
        sub.DeliveredAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync();

        var allowed = await reviews.CreateReview(
            product.Id, new CreateReviewRequest(4, "Good product"), db, MockUser("buyer-1"), CancellationToken.None);
        Assert.That(allowed.Result, Is.TypeOf<Created<ProductReviewDto>>());

        var updated = await db.Products.FirstAsync(p => p.Id == product.Id);
        Assert.That(updated.AverageRating, Is.EqualTo(4.0m));
        Assert.That(updated.ReviewCount, Is.EqualTo(1));
    }

    [Test]
    public async Task ReturnRequest_BlockedAfterReturnWindowDays()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);

        var product = await db.Products.Include(p => p.Variants).Include(p => p.Category).FirstAsync();
        var variant = product.Variants.First();

        var order = new Order { BuyerUserId = "buyer-2", OrderNumber = "ORD-2", IdempotencyKey = "idem-2", TotalPaise = variant.PricePaise };
        var sub = new SubOrder
        {
            SubOrderNumber = "ORD-2-1",
            SellerProfileId = product.SellerProfileId,
            Status = SubOrderStatus.Delivered,
            SubtotalPaise = variant.PricePaise,
            DeliveredAt = DateTimeOffset.UtcNow.AddDays(-30) // well past ReturnWindowDays
        };
        sub.Items.Add(new OrderItem
        {
            ProductId = product.Id,
            ProductVariantId = variant.Id,
            ProductTitleSnapshot = product.Title,
            VariantLabelSnapshot = variant.Label,
            SkuSnapshot = variant.Sku,
            Quantity = 1,
            UnitPricePaise = variant.PricePaise,
            LineTotalPaise = variant.PricePaise
        });
        order.SubOrders.Add(sub);
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var returns = new SubOrderReturnsEndpoints();
        var result = await returns.RequestReturn(
            sub.Id, new CreateReturnRequest("Expired return"), db, MockUser("buyer-2"), CancellationToken.None);
        Assert.That(result.Result, Is.TypeOf<BadRequest<string>>());
    }

    [Test]
    public async Task RefundAndSettlement_CreateBalancedLedgerEntries()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        await MarketplaceDevSeeder.SeedAsync(db);

        var seller = await db.SellerProfiles.FirstAsync();
        var order = new Order { BuyerUserId = "buyer-3", OrderNumber = "ORD-3", IdempotencyKey = "idem-3", TotalPaise = 100000, PaymentStatus = PaymentStatus.Captured };
        var sub = new SubOrder
        {
            SubOrderNumber = "ORD-3-1",
            SellerProfileId = seller.Id,
            Status = SubOrderStatus.Delivered,
            SubtotalPaise = 100000,
            CommissionPaise = 5000,
            FeesPaise = 1000,
            RefundedPaise = 0,
            DeliveredAt = DateTimeOffset.UtcNow.AddDays(-10)
        };
        order.SubOrders.Add(sub);
        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var settlementService = new SettlementCalculationService(db);
        var drafts = await settlementService.GenerateWeeklyDraftsAsync(
            DateTimeOffset.UtcNow.AddDays(-14), DateTimeOffset.UtcNow.AddDays(-7), 7);
        Assert.That(drafts.Count, Is.EqualTo(1));
        Assert.That(drafts[0].NetPayoutPaise, Is.EqualTo(94000));

        await settlementService.MarkPaidAsync(drafts[0].Id, "UTR123456");

        // Also test refund ledger balance
        var retReq = new ReturnRequest
        {
            SubOrderId = sub.Id,
            BuyerUserId = "buyer-3",
            Reason = "Damaged",
            RefundAmountPaise = 20000
        };
        db.ReturnRequests.Add(retReq);
        await db.SaveChangesAsync();

        var adminReturns = new AdminReturnsEndpoints();
        await adminReturns.ReviewReturn(
            retReq.Id, new ReviewReturnRequest("approve", "Approved"), new DevPaymentGateway(),
            db, MockUser("admin-1"), CancellationToken.None);

        var entries = await db.LedgerEntries.ToListAsync();
        var totalDebits = entries.Where(e => e.Direction == LedgerDirection.Debit).Sum(e => e.AmountPaise);
        var totalCredits = entries.Where(e => e.Direction == LedgerDirection.Credit).Sum(e => e.AmountPaise);
        Assert.That(totalDebits, Is.EqualTo(totalCredits));
    }

    [Test]
    public async Task OutboxDispatcher_ProcessesBoundedBatchCleanly()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;

        for (var i = 0; i < 65; i++)
        {
            db.OutboxEvents.Add(new OutboxEvent { EventType = "Test.Event", PayloadJson = $"{{\"i\":{i}}}" });
        }
        await db.SaveChangesAsync();

        var firstBatch = await OutboxDispatcherService.ProcessBatchAsync(db);
        Assert.That(firstBatch, Is.EqualTo(50));

        var secondBatch = await OutboxDispatcherService.ProcessBatchAsync(db);
        Assert.That(secondBatch, Is.EqualTo(15));

        var thirdBatch = await OutboxDispatcherService.ProcessBatchAsync(db);
        Assert.That(thirdBatch, Is.EqualTo(0));
    }
}
