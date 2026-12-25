namespace Panacee.Sigma.Domain.Entities;

public class WishlistItem : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public required int ProductId { get; set; }

    public Product Product { get; set; } = null!;
}
