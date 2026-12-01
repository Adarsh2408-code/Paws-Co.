namespace Panacee.Sigma.Application.Courses;

public record CourseListItemDto
{
    public int Id { get; init; }
    public required string Title { get; init; }
    public string? Description { get; init; }
    public string? ThumbnailUrl { get; init; }
    public string? Category { get; init; }
    public decimal Price { get; init; }
    public bool IsFree { get; init; }
    public int Status { get; init; }
    public int LessonCount { get; init; }
    public required string CreatorUserId { get; init; }
    public int ViewCount { get; init; }
}

/// <summary>Published courses the current user is enrolled in, with completion progress.</summary>
public record EnrolledCourseListItemDto : CourseListItemDto
{
    public int ProgressPercent { get; init; }
}

public record LessonItemDto
{
    public int Id { get; init; }
    public required string Title { get; init; }
    public string? VideoUrl { get; init; }
    public int SortOrder { get; init; }
    public int? DurationSeconds { get; init; }
    public bool IsCompleted { get; init; }
    public int LastPositionSeconds { get; init; }
}

public record CourseDetailDto
{
    public int Id { get; init; }
    public required string Title { get; init; }
    public string? Description { get; init; }
    public string? ThumbnailUrl { get; init; }
    public string? PreviewVideoUrl { get; init; }
    public string? Category { get; init; }
    public decimal Price { get; init; }
    public bool IsFree { get; init; }
    public int Status { get; init; }
    public int Version { get; init; }
    public required string CreatorUserId { get; init; }
    public int ViewCount { get; init; }
    public IReadOnlyList<LessonItemDto> Lessons { get; init; } = Array.Empty<LessonItemDto>();
    public bool IsEnrolled { get; init; }
    public bool IsCreator { get; init; }
}

public record CourseAnalyticsDto
{
    public int CourseId { get; init; }
    public int ViewCount { get; init; }
    public int EnrollmentCount { get; init; }
    public double CompletionRate { get; init; }
    public IReadOnlyList<LessonCompletionStatDto> LessonCompletionCounts { get; init; } = Array.Empty<LessonCompletionStatDto>();
}

public record LessonCompletionStatDto
{
    public int LessonId { get; init; }
    public required string Title { get; init; }
    public int CompletedCount { get; init; }
}
