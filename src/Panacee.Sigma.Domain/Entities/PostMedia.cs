namespace Panacee.Sigma.Domain.Entities;

public class PostMedia : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string MediaUrl { get; set; }

    public int SortOrder { get; set; }

    public string? ThumbnailUrl { get; set; }

    /// <summary>1 = image, 2 = video</summary>
    public int MediaKind { get; set; } = 1;
}
