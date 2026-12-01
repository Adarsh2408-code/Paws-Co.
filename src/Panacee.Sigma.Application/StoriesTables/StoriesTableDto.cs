namespace Panacee.Sigma.Application.StoriesTables;

public class StoriesTableDto
{
    public int Id { get; init; }
    public int PostId { get; init; }
    public string AuthorUserId { get; init; } = string.Empty;
    public string AuthorUserName { get; init; } = string.Empty;
    public string? AuthorProfileImage { get; init; }
    public string? MediaUrl { get; init; }
    public string? Content { get; init; }
    public string? ViewersId { get; init; }
    public int Replies { get; init; }
    public string? Reaction { get; init; }
    public int ViewerCount { get; init; }
    public bool IsOwner { get; init; }
    public bool HasViewed { get; init; }
    public DateTimeOffset Expiration { get; init; }
    public DateTimeOffset Created { get; init; }
    public List<StoryViewerDto> ViewerDetails { get; init; } = new();
    public List<StoryReplyDto> ReplyDetails { get; init; } = new();
}

public class StoryViewerDto
{
    public string UserId { get; init; } = string.Empty;
    public string UserName { get; init; } = string.Empty;
    public string? ProfileImage { get; init; }
}

public class StoryReplyDto
{
    public string UserId { get; init; } = string.Empty;
    public string UserName { get; init; } = string.Empty;
    public string? ProfileImage { get; init; }
    public string Message { get; init; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; }
}
