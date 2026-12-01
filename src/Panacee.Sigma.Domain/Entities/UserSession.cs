namespace Panacee.Sigma.Domain.Entities;

public class UserSession
{
    public Guid Id { get; set; }

    public required string UserId { get; set; }

    /// <summary>Optional stable id from the client (e.g. app install) to merge heartbeats into one row.</summary>
    public string? ClientDeviceId { get; set; }

    public string? DeviceLabel { get; set; }

    public string? IpAddress { get; set; }

    public DateTimeOffset CreatedUtc { get; set; }

    public DateTimeOffset LastSeenUtc { get; set; }
}
