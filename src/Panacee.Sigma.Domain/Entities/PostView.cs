namespace Panacee.Sigma.Domain.Entities;

/// <summary>One row per viewer/post for deduplicated view counting.</summary>
public class PostView : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string ViewerUserId { get; set; }

    public DateTimeOffset FirstViewedUtc { get; set; }
}
