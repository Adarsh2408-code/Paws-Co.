using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.AuditLogs;

public class AuditLogDto
{
    public int Id { get; init; }
    public string? ActorUserId { get; init; }
    public string Action { get; init; } = string.Empty;
    public string EntityType { get; init; } = string.Empty;
    public string? EntityId { get; init; }
    public string? MetadataJson { get; init; }
    public AuditLogLevel Level { get; init; }
    public string? Source { get; init; }
    public DateTimeOffset Created { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<AuditLog, AuditLogDto>();
        }
    }
}
