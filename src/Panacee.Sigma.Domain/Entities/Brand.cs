namespace Panacee.Sigma.Domain.Entities;

public class Brand : BaseAuditableEntity
{
    public required int SectorId { get; set; }

    public required string Name { get; set; }

    public required string Slug { get; set; }

    public string? LogoUrl { get; set; }

    public bool IsVerified { get; set; }

    public Sector Sector { get; set; } = null!;
}
