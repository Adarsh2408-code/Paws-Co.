namespace Panacee.Sigma.Domain.Entities;

public class Hashtag : BaseAuditableEntity
{
    public required string Name { get; set; }

    public required string NormalizedName { get; set; }

    public int UsageCount { get; set; }

    public ICollection<PostHashtag> PostHashtags { get; set; } = new List<PostHashtag>();
}
