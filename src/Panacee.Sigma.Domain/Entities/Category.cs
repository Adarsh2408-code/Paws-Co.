namespace Panacee.Sigma.Domain.Entities;

public class Category : BaseAuditableEntity
{
    public required int SectorId { get; set; }

    public int? ParentId { get; set; }

    public required string Slug { get; set; }

    public required string Name { get; set; }

    public string? NameHi { get; set; }

    public string? Description { get; set; }

    public int ReturnWindowDays { get; set; } = 7;

    public int CommissionBps { get; set; } = 500; // 5%

    public int SortOrder { get; set; }

    public bool IsActive { get; set; } = true;

    public string? IconUrl { get; set; }

    public Sector Sector { get; set; } = null!;

    public Category? Parent { get; set; }

    public ICollection<Category> Children { get; set; } = new List<Category>();

    public ICollection<AttributeDefinition> AttributeDefinitions { get; set; } = new List<AttributeDefinition>();
}
