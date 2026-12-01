namespace Panacee.Sigma.Domain.Entities;

public class Comment : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string UserId { get; set; }

    public required string Body { get; set; }

    public bool IsRemoved { get; set; }

    public int LikesCount { get; set; }
}
