namespace Panacee.Sigma.Domain.Entities;

public class PostEditHistory : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string EditorUserId { get; set; }

    public required string SnapshotJson { get; set; }
}
