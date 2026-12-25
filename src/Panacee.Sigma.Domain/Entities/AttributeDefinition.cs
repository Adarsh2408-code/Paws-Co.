namespace Panacee.Sigma.Domain.Entities;

public class AttributeDefinition : BaseAuditableEntity
{
    public required int CategoryId { get; set; }

    public required string Key { get; set; }

    public required string Label { get; set; }

    public string? LabelHi { get; set; }

    public AttributeDataType DataType { get; set; } = AttributeDataType.Text;

    public bool IsRequired { get; set; }

    public bool IsFilterable { get; set; }

    public string? OptionsJson { get; set; } // JSON array for select/multiselect

    public int SortOrder { get; set; }

    public Category Category { get; set; } = null!;
}
