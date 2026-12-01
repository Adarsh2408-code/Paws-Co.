namespace Panacee.Sigma.Domain.Entities;

public class Lesson : BaseAuditableEntity
{
    public int CourseId { get; set; }

    public Course Course { get; set; } = null!;

    public required string Title { get; set; }

    public string? VideoUrl { get; set; }

    public int SortOrder { get; set; }

    public int? DurationSeconds { get; set; }

    public ICollection<LessonProgress> ProgressEntries { get; set; } = new List<LessonProgress>();
}
