namespace Panacee.Sigma.Domain.Entities;

public class SellerProfile : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public int? CompanyDetailId { get; set; }

    public required string StoreName { get; set; }

    public required string Slug { get; set; }

    public string? Description { get; set; }

    public string? LogoUrl { get; set; }

    public string? BannerUrl { get; set; }

    public string? ContactPhone { get; set; }

    public string? ContactEmail { get; set; }

    // Sensitive — masked / tokenised, never logged or returned publicly
    public string? Gstin { get; set; }

    public string? Pan { get; set; }

    public SellerBusinessType BusinessType { get; set; } = SellerBusinessType.Individual;

    public string? RegisteredAddress { get; set; }

    public KycStatus KycStatus { get; set; } = KycStatus.Draft;

    public string? KycRejectionReason { get; set; }

    // Payment provider token (never raw bank account number)
    public string? PayoutAccountRef { get; set; }

    public string? PayoutAccountLast4 { get; set; }

    public double AverageRating { get; set; }

    public int RatingCount { get; set; }

    public bool IsVerifiedBadge { get; set; }

    public string? ReviewedBy { get; set; }

    public DateTimeOffset? ReviewedAt { get; set; }

    public bool IsSuspended { get; set; }

    public bool IsApprovedSeller => KycStatus == KycStatus.Approved && !IsSuspended;

    public ICollection<SellerPickupAddress> PickupAddresses { get; set; } = new List<SellerPickupAddress>();

    public ICollection<SellerKycDocument> KycDocuments { get; set; } = new List<SellerKycDocument>();
}
