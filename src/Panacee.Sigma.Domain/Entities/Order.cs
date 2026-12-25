using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class Order : BaseAuditableEntity
{
    public string OrderNumber { get; set; } = string.Empty;
    public string BuyerUserId { get; set; } = string.Empty;
    public string IdempotencyKey { get; set; } = string.Empty;
    public PaymentMethod PaymentMethod { get; set; }
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;

    public long SubtotalPaise { get; set; }
    public long DiscountPaise { get; set; }
    public long ShippingPaise { get; set; }
    public long TaxPaise { get; set; }
    public long TotalPaise { get; set; }

    public string ShippingAddressSnapshotJson { get; set; } = "{}";
    public string? CouponCode { get; set; }

    public ICollection<SubOrder> SubOrders { get; set; } = new List<SubOrder>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}

public class SubOrder : BaseAuditableEntity
{
    public string SubOrderNumber { get; set; } = string.Empty;
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public int SellerProfileId { get; set; }
    public SellerProfile SellerProfile { get; set; } = null!;
    public SubOrderStatus Status { get; set; } = SubOrderStatus.PendingPayment;

    public long SubtotalPaise { get; set; }
    public long ShippingPaise { get; set; }
    public long TaxPaise { get; set; }
    public long CommissionPaise { get; set; }
    public long FeesPaise { get; set; }
    public long RefundedPaise { get; set; }
    public long TotalPaise { get; set; }
    public long CodFeePaise { get; set; }

    public string? TrackingNumber { get; set; }
    public string? CourierName { get; set; }
    public string? AwbUrl { get; set; }
    public DateTimeOffset? ShippedAt { get; set; }
    public DateTimeOffset? DeliveredAt { get; set; }
    public bool IsSettled { get; set; }
    public int? SettlementId { get; set; }

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public ICollection<Shipment> Shipments { get; set; } = new List<Shipment>();
    public ICollection<ReturnRequest> ReturnRequests { get; set; } = new List<ReturnRequest>();
    public ICollection<SubOrderStatusHistory> StatusHistory { get; set; } = new List<SubOrderStatusHistory>();
}

public class OrderItem : BaseAuditableEntity
{
    public int SubOrderId { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public int ProductVariantId { get; set; }
    public ProductVariant ProductVariant { get; set; } = null!;

    public string ProductTitleSnapshot { get; set; } = string.Empty;
    public string VariantLabelSnapshot { get; set; } = string.Empty;
    public string SkuSnapshot { get; set; } = string.Empty;
    public long UnitPricePaise { get; set; }
    public int Quantity { get; set; }
    public int GstRateBps { get; set; }
    public long TaxPaise { get; set; }
    public long LineTotalPaise { get; set; }
}
