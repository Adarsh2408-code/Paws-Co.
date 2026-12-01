namespace Panacee.Sigma.Domain.Entities;

public class CourseEnrollment : BaseAuditableEntity
{
    public int CourseId { get; set; }

    public Course Course { get; set; } = null!;

    public required string UserId { get; set; }
}
