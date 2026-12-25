namespace Panacee.Sigma.Domain.Entities;

public class FeatureFlag : BaseAuditableEntity
{
    public required string Key { get; set; }

    public bool IsEnabled { get; set; }

    public string? Description { get; set; }

    public FeatureFlagAudience Audience { get; set; } = FeatureFlagAudience.All;

    public string? UpdatedBy { get; set; }
}
