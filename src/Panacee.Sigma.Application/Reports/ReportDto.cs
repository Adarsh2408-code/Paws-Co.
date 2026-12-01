using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Reports;

public class ReportDto
{
    public int Id { get; init; }
    public string ReporterUserId { get; init; } = string.Empty;
    public ReportTargetType TargetType { get; init; }
    public string TargetId { get; init; } = string.Empty;
    public string Reason { get; init; } = string.Empty;
    public string? Details { get; init; }
    public ReportStatus Status { get; init; }
    public ReportSeverity Severity { get; init; }
    public string? ReviewedByUserId { get; init; }
    public DateTimeOffset? ReviewedAt { get; init; }
    public string? ReviewNotes { get; init; }
    public DateTimeOffset Created { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<Report, ReportDto>();
        }
    }
}
