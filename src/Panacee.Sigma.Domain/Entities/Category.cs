using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class Category : BaseAuditableEntity
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public int? ParentCategoryId { get; set; }
    public Category? ParentCategory { get; set; }
    public PetSpecies? Species { get; set; }
    public int ReturnWindowDays { get; set; } = 7;
    public bool IsConsumable { get; set; }
    public int? CommissionRateBpsOverride { get; set; }
    public int SortOrder { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<Category> SubCategories { get; set; } = new List<Category>();
    public ICollection<Product> Products { get; set; } = new List<Product>();
}
