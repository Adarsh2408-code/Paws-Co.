namespace Panacee.Sigma.Domain.Entities;

/// <summary>One row per user who liked a post (authoritative; <see cref="Post.LikesCount"/> is denormalized).</summary>
public class PostLike
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string UserId { get; set; }

    public DateTimeOffset Created { get; set; }
}
