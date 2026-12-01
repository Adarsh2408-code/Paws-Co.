namespace Panacee.Sigma.Domain.Entities;

public class PostUserTag : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string TaggedUserId { get; set; }
}
