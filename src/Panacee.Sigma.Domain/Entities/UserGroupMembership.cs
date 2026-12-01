namespace Panacee.Sigma.Domain.Entities;

public class UserGroupMembership : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public int? UserDetailId { get; set; }

    public required string RoomJid { get; set; }

    public required string RoomName { get; set; }

    public string? GroupName { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTimeOffset? RemovedAt { get; set; }
}
