namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IGroupMembershipService
{
    Task<IReadOnlyList<GroupMembershipDto>> GetJoinedRoomsAsync(string userId, CancellationToken cancellationToken);

    Task<GroupMembershipChangeResult> AddUserToRoomAsync(
        string userId,
        string roomJidOrName,
        string? groupName,
        CancellationToken cancellationToken);

    Task<GroupMembershipChangeResult> RemoveUserFromRoomAsync(
        string userId,
        string roomJidOrName,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<GroupMembershipDto>> AssignDefaultRoomsAsync(string userId, CancellationToken cancellationToken);
}

public sealed record GroupMembershipDto(
    string UserId,
    string RoomJid,
    string RoomName,
    string GroupName);

public sealed record GroupMembershipChangeResult(
    bool Changed,
    GroupMembershipDto Membership);
