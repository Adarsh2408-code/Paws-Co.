using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class ProductReview : BaseAuditableEntity
{
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public string BuyerUserId { get; set; } = string.Empty;
    public int SubOrderId { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
    public int Rating { get; set; }
    public string? Title { get; set; }
    public string Body { get; set; } = string.Empty;
    public bool IsVerifiedPurchase { get; set; }
}

public class Coupon : BaseAuditableEntity
{
    public string Code { get; set; } = string.Empty;
    public CouponDiscountType DiscountType { get; set; }
    public long Value { get; set; }
    public long MinOrderPaise { get; set; }
    public long? MaxDiscountPaise { get; set; }
    public int? UsageLimit { get; set; }
    public int UsedCount { get; set; }
    public DateTimeOffset ValidFrom { get; set; }
    public DateTimeOffset ValidTo { get; set; }
    public bool IsActive { get; set; } = true;
}
