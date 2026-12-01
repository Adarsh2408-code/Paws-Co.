namespace Panacee.Sigma.Application.Posts.Queries.GetPosts;

public class PostMediaDto
{
    public required string MediaUrl { get; init; }

    public int SortOrder { get; init; }

    public string? ThumbnailUrl { get; init; }

    /// <summary>1 = image, 2 = video</summary>
    public int MediaKind { get; init; }
}
