namespace Panacee.Sigma.Domain.Entities;

public class PostCollaborator : BaseAuditableEntity
{
    public int PostId { get; set; }

    public Post Post { get; set; } = null!;

    public required string UserId { get; set; }

    /// <summary>0 = invited, 1 = accepted</summary>
    public int Status { get; set; }
}
