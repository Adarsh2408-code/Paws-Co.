namespace Panacee.Sigma.Application.Comments;

public class CommentDto
{
    public int Id { get; init; }
    public int PostId { get; init; }
    public required string UserId { get; init; }
    public string UserName { get; init; } = "";
    public required string Body { get; init; }
    public DateTimeOffset Created { get; init; }
    public bool IsRemoved { get; init; }
    public int LikesCount { get; init; }

    public bool LikedByCurrentUser { get; init; }
}
