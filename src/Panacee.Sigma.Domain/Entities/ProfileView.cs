namespace Panacee.Sigma.Domain.Entities;

public class ProfileView
{
    public long Id { get; set; }

    public required string ViewerId { get; set; }

    public required string ProfileUserId { get; set; }

    public DateTime ViewedUtc { get; set; }
}
