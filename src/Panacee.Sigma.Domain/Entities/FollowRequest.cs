using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

/// <summary>Pending follow request. Accepted requests become <see cref="UserFollow"/> and this row is removed.</summary>
public class FollowRequest
{
    public int Id { get; set; }

    public required string RequesterId { get; set; }

    public required string TargetUserId { get; set; }

    public DateTime CreatedUtc { get; set; }
}
