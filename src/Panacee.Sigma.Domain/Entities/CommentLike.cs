namespace Panacee.Sigma.Domain.Entities;

/// <summary>One row per user who liked a comment (like-only; no emoji reactions).</summary>
public class CommentLike
{
    public int CommentId { get; set; }

    public Comment Comment { get; set; } = null!;

    public required string UserId { get; set; }

    public DateTimeOffset Created { get; set; }
}
