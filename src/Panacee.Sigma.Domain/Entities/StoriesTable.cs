namespace Panacee.Sigma.Domain.Entities;

public class StoriesTable : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    /// <summary>Optional list of viewer user ids (JSON array, comma-separated, etc.).</summary>
    public string? ViewersId { get; set; }

    public int Replies { get; set; }

    public string? Reaction { get; set; }

    public DateTimeOffset Expiration { get; set; }
}
