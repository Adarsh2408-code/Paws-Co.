namespace Panacee.Sigma.Domain.Entities;

public class Report : BaseAuditableEntity
{
    public required string ReporterUserId { get; set; }

    public ReportTargetType TargetType { get; set; }

    public required string TargetId { get; set; }

    public required string Reason { get; set; }

    public string? Details { get; set; }

    public ReportStatus Status { get; set; } = ReportStatus.Pending;

    public ReportSeverity Severity { get; set; } = ReportSeverity.Medium;

    public string? ReviewedByUserId { get; set; }

    public DateTimeOffset? ReviewedAt { get; set; }

    public string? ReviewNotes { get; set; }
}
