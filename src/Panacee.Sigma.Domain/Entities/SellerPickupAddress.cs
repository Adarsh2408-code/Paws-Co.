namespace Panacee.Sigma.Domain.Entities;

public class SellerPickupAddress : BaseAuditableEntity
{
    public required int SellerId { get; set; }

    public required string Label { get; set; }

    public required string ContactName { get; set; }

    public required string Phone { get; set; }

    public required string AddressLine1 { get; set; }

    public string? AddressLine2 { get; set; }

    public required string City { get; set; }

    public required string State { get; set; }

    public required string Pincode { get; set; }

    public bool IsDefault { get; set; }

    public SellerProfile Seller { get; set; } = null!;
}
