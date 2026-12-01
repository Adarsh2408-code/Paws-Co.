namespace Panacee.Sigma.Application.Posts.Queries.GetPosts;

public record PostCourseSummaryDto
{
    public int Id { get; init; }
    public required string Title { get; init; }
    public string? ThumbnailUrl { get; init; }
    public bool IsFree { get; init; }
    public decimal Price { get; init; }
}
