using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class ConnectionRequest
{
    public int Id { get; set; }

    public required string RequesterId { get; set; }

    public required string TargetUserId { get; set; }

    public ConnectionRequestStatus Status { get; set; }

    public DateTime CreatedUtc { get; set; }

    public DateTime? RespondedUtc { get; set; }
}
