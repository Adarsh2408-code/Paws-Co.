namespace Panacee.Sigma.Domain.Entities;

/// <summary>Dedupes course view analytics: one row per (course, viewer).</summary>
public class CourseUserView
{
    public int CourseId { get; set; }

    public Course Course { get; set; } = null!;

    public required string UserId { get; set; }

    public DateTimeOffset FirstViewedUtc { get; set; }
}
