namespace Panacee.Sigma.Domain.Entities;

public class UserAddress : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public required string Label { get; set; }

    public required string RecipientName { get; set; }

    public required string Phone { get; set; }

    public required string AddressLine1 { get; set; }

    public string? AddressLine2 { get; set; }

    public required string City { get; set; }

    public required string State { get; set; }

    public required string Pincode { get; set; }

    public bool IsDefault { get; set; }
}
