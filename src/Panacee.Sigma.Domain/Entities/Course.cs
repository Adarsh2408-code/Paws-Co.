using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class Course : BaseAuditableEntity
{
    public required string CreatorUserId { get; set; }

    public required string Title { get; set; }

    public string? Description { get; set; }

    public string? ThumbnailUrl { get; set; }

    public string? PreviewVideoUrl { get; set; }

    public decimal Price { get; set; }

    public bool IsFree { get; set; }

    public string? Category { get; set; }

    public CourseStatus Status { get; set; } = CourseStatus.Draft;

    /// <summary>Monotonic version for basic course versioning.</summary>
    public int Version { get; set; } = 1;

    public DateTimeOffset? DraftSavedAt { get; set; }

    public int ViewCount { get; set; }

    public ICollection<Lesson> Lessons { get; set; } = new List<Lesson>();

    public ICollection<CourseEnrollment> Enrollments { get; set; } = new List<CourseEnrollment>();
}
