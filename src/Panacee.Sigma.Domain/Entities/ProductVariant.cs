namespace Panacee.Sigma.Domain.Entities;

public class ProductVariant : BaseAuditableEntity
{
    public required int ProductId { get; set; }

    public required string Sku { get; set; }

    public required string Title { get; set; }

    public long PricePaise { get; set; }

    public long? MrpPaise { get; set; }

    public int StockQuantity { get; set; }

    public int? WeightGrams { get; set; }

    public bool IsActive { get; set; } = true;

    public Product Product { get; set; } = null!;
}
