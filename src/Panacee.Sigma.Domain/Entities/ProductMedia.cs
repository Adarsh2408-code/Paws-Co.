namespace Panacee.Sigma.Domain.Entities;

public class ProductMedia : BaseAuditableEntity
{
    public required int ProductId { get; set; }

    public required string Url { get; set; }

    public string? AltText { get; set; }

    public int SortOrder { get; set; }

    public MediaStatus Status { get; set; } = MediaStatus.Ready;

    public Product Product { get; set; } = null!;
}
