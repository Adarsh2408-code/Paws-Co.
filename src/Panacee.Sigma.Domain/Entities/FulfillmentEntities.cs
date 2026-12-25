namespace Panacee.Sigma.Domain.Entities;

public class SubOrderItem : BaseAuditableEntity
{
    public int SubOrderId { get; set; }
    public int ProductId { get; set; }
    public int ProductVariantId { get; set; }
    public string ProductTitle { get; set; } = string.Empty;
    public string VariantTitle { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public long UnitPricePaise { get; set; }
    public long LineTotalPaise { get; set; }

    public SubOrder SubOrder { get; set; } = null!;
    public Product Product { get; set; } = null!;
}
