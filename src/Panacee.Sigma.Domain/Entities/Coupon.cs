namespace Panacee.Sigma.Domain.Entities;

public class Coupon : BaseAuditableEntity
{
    public required string Code { get; set; }

    public string? Description { get; set; }

    public CouponDiscountType DiscountType { get; set; } = CouponDiscountType.Percent;

    public long DiscountValue { get; set; }

    public long MinOrderValuePaise { get; set; }

    public long? MaxDiscountPaise { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTimeOffset? ExpiresAt { get; set; }
}
