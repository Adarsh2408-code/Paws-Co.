namespace Panacee.Sigma.Domain.Entities;

public class SellerStatusHistory : BaseAuditableEntity
{
    public required int SellerId { get; set; }

    public KycStatus From { get; set; }

    public KycStatus To { get; set; }

    public string? Reason { get; set; }

    public string? ChangedBy { get; set; }

    public SellerProfile Seller { get; set; } = null!;
}
