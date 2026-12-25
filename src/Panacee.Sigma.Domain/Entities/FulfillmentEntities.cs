namespace Panacee.Sigma.Domain.Entities;

public class Order : BaseAuditableEntity
{
    public required string BuyerUserId { get; set; }
    public required string OrderNumber { get; set; }
    public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Prepaid;
    public long TotalPaise { get; set; }
    public string? PaymentRef { get; set; }
    public bool IsPaid { get; set; }
    public string? ShippingPincode { get; set; }
    public ICollection<SubOrder> SubOrders { get; set; } = new List<SubOrder>();
}

public class SubOrder : BaseAuditableEntity
{
    public required int OrderId { get; set; }
    public required int SellerProfileId { get; set; }
    public SubOrderStatus Status { get; set; } = SubOrderStatus.PendingConfirmation;
    public long SubtotalPaise { get; set; }
    public long CommissionPaise { get; set; }
    public long FeesPaise { get; set; }
    public long RefundedPaise { get; set; }
    public string? Awb { get; set; }
    public string? CourierName { get; set; }
    public DateTimeOffset? ShippedAt { get; set; }
    public DateTimeOffset? DeliveredAt { get; set; }
    public bool IsSettled { get; set; }
    public int? SettlementId { get; set; }

    public Order Order { get; set; } = null!;
    public SellerProfile SellerProfile { get; set; } = null!;
    public ICollection<SubOrderItem> Items { get; set; } = new List<SubOrderItem>();
    public ICollection<SubOrderStatusHistory> StatusHistory { get; set; } = new List<SubOrderStatusHistory>();
}

public class SubOrderItem : BaseAuditableEntity
{
    public required int SubOrderId { get; set; }
    public required int ProductId { get; set; }
    public required int ProductVariantId { get; set; }
    public required string ProductTitle { get; set; }
    public required string VariantTitle { get; set; }
    public int Quantity { get; set; }
    public long UnitPricePaise { get; set; }
    public long LineTotalPaise { get; set; }

    public SubOrder SubOrder { get; set; } = null!;
    public Product Product { get; set; } = null!;
}

public class SubOrderStatusHistory : BaseAuditableEntity
{
    public required int SubOrderId { get; set; }
    public SubOrderStatus FromStatus { get; set; }
    public SubOrderStatus ToStatus { get; set; }
    public string? ActorUserId { get; set; }
    public string? Note { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
}

public class ReturnRequest : BaseAuditableEntity
{
    public required int SubOrderId { get; set; }
    public required string BuyerUserId { get; set; }
    public required string Reason { get; set; }
    public ReturnRequestStatus Status { get; set; } = ReturnRequestStatus.Requested;
    public long RefundAmountPaise { get; set; }
    public string? AdminNote { get; set; }
    public string? ReviewedBy { get; set; }
    public DateTimeOffset? ReviewedAt { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
}

public class ProductReview : BaseAuditableEntity
{
    public required int ProductId { get; set; }
    public required string BuyerUserId { get; set; }
    public required int SubOrderId { get; set; }
    public int Rating { get; set; } // 1..5
    public string? Title { get; set; }
    public string? Body { get; set; }
    public Product Product { get; set; } = null!;
}

public class LedgerEntry : BaseAuditableEntity
{
    public required string AccountCode { get; set; }
    public required LedgerEntryType EntryType { get; set; }
    public long DebitPaise { get; set; }
    public long CreditPaise { get; set; }
    public int? SubOrderId { get; set; }
    public int? SettlementId { get; set; }
    public int? SellerProfileId { get; set; }
    public string? Reference { get; set; }
    public string? Note { get; set; }
}

public class Settlement : BaseAuditableEntity
{
    public required int SellerProfileId { get; set; }
    public DateTimeOffset PeriodStart { get; set; }
    public DateTimeOffset PeriodEnd { get; set; }
    public long GrossSalesPaise { get; set; }
    public long CommissionPaise { get; set; }
    public long FeesPaise { get; set; }
    public long RefundsPaise { get; set; }
    public long NetPayoutPaise { get; set; }
    public SettlementStatus Status { get; set; } = SettlementStatus.Draft;
    public string? PayoutReference { get; set; }
    public DateTimeOffset? PaidAt { get; set; }
    public SellerProfile SellerProfile { get; set; } = null!;
}

public class OutboxEvent : BaseAuditableEntity
{
    public required string EventType { get; set; }
    public required string PayloadJson { get; set; }
    public int RetryCount { get; set; }
    public bool IsProcessed { get; set; }
    public DateTimeOffset? ProcessedAt { get; set; }
    public string? LastError { get; set; }
}
