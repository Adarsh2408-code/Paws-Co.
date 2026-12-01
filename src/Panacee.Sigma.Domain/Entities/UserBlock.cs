namespace Panacee.Sigma.Domain.Entities;

public class UserBlock
{
    public required string BlockerId { get; set; }

    public required string BlockedUserId { get; set; }

    public DateTime CreatedUtc { get; set; }
}
