using Panacee.Sigma.Domain.Common;

namespace Panacee.Sigma.Domain.Entities;

public class ProductVariant : BaseAuditableEntity
{
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public string Sku { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public long PricePaise { get; set; }
    public long MrpPaise { get; set; }
    public int StockQuantity { get; set; }
    public int WeightGrams { get; set; }
    public int LengthCm { get; set; }
    public int WidthCm { get; set; }
    public int HeightCm { get; set; }
    public string? HsnCode { get; set; }
    public int GstRateBps { get; set; } = 1800;
    public bool IsActive { get; set; } = true;

    /// <summary>
    /// Cross-provider optimistic concurrency token (mapped to xmin on PostgreSQL, incremented in SaveChangesAsync on SQLite).
    /// </summary>
    public long RowVersion { get; set; } = 1;
}
