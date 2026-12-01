namespace Panacee.Sigma.Domain.Entities;

public class LessonProgress : BaseAuditableEntity
{
    public int LessonId { get; set; }

    public Lesson Lesson { get; set; } = null!;

    public required string UserId { get; set; }

    public bool IsCompleted { get; set; }

    public int LastPositionSeconds { get; set; }
}
