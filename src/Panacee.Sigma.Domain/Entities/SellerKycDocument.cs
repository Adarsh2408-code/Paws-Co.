namespace Panacee.Sigma.Domain.Entities;

public class SellerKycDocument : BaseAuditableEntity
{
    public required int SellerId { get; set; }

    public KycDocumentType Type { get; set; }

    // Private S3 object key; access only via short-lived signed URL
    public required string FileUrl { get; set; }

    public KycStatus Status { get; set; } = KycStatus.Draft;

    public string? ReviewerNote { get; set; }

    public string? ReviewedBy { get; set; }

    public DateTimeOffset? ReviewedAt { get; set; }

    public SellerProfile Seller { get; set; } = null!;
}
