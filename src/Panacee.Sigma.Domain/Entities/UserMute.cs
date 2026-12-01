namespace Panacee.Sigma.Domain.Entities;

public class UserMute
{
    public required string MuterId { get; set; }

    public required string MutedUserId { get; set; }

    public DateTime CreatedUtc { get; set; }
}
