namespace Panacee.Sigma.Domain.Entities;

public class AuditLog : BaseAuditableEntity
{
    public string? ActorUserId { get; set; }

    public required string Action { get; set; }

    public required string EntityType { get; set; }

    public string? EntityId { get; set; }

    public string? MetadataJson { get; set; }

    public AuditLogLevel Level { get; set; } = AuditLogLevel.Info;

    public string? Source { get; set; }
}
