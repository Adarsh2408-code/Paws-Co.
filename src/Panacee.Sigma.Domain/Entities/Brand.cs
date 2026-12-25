using Panacee.Sigma.Domain.Common;

namespace Panacee.Sigma.Domain.Entities;

public class Brand : BaseAuditableEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? LogoUrl { get; set; }
    public bool IsVerified { get; set; }

    public ICollection<Product> Products { get; set; } = new List<Product>();
}
