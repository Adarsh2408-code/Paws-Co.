using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Panacee.Sigma.Infrastructure.Services.Chat;

public sealed class GroupMembershipService : IGroupMembershipService
{
    private readonly IApplicationDbContext _db;
    private readonly IEjabberdService _ejabberd;
    private readonly IGroupMembershipEventPublisher _events;
    private readonly IConfiguration _configuration;

    public GroupMembershipService(
        IApplicationDbContext db,
        IEjabberdService ejabberd,
        IGroupMembershipEventPublisher events,
        IConfiguration configuration)
    {
        _db = db;
        _ejabberd = ejabberd;
        _events = events;
        _configuration = configuration;
    }

    public async Task<IReadOnlyList<GroupMembershipDto>> GetJoinedRoomsAsync(string userId, CancellationToken cancellationToken)
    {
        return await _db.UserGroupMemberships
            .AsNoTracking()
            .Where(x => x.UserId == userId && x.IsActive)
            .OrderBy(x => x.GroupName ?? x.RoomName)
            .Select(x => new GroupMembershipDto(x.UserId, x.RoomJid, x.RoomName, x.GroupName ?? x.RoomName))
            .ToListAsync(cancellationToken);
    }

    public async Task<GroupMembershipChangeResult> AddUserToRoomAsync(
        string userId,
        string roomJidOrName,
        string? groupName,
        CancellationToken cancellationToken)
    {
        var room = NormalizeRoom(roomJidOrName);
        var target = await ResolveUserAsync(userId, cancellationToken);

        await _ejabberd.CreateRoomAsync(room.RoomName, MucService());
        await _ejabberd.SetRoomAffiliationAsync(room.RoomName, EjabberdUserNode(target.UserId, target.UserDetail), "member", MucService());

        var existing = await _db.UserGroupMemberships
            .FirstOrDefaultAsync(x => x.UserId == target.UserId && x.RoomJid == room.RoomJid, cancellationToken);

        var changed = existing is null || !existing.IsActive;
        if (existing is null)
        {
            existing = new UserGroupMembership
            {
                UserId = target.UserId,
                UserDetailId = target.UserDetail?.Id,
                RoomJid = room.RoomJid,
                RoomName = room.RoomName,
                GroupName = DisplayName(groupName, room.RoomName),
                IsActive = true
            };
            _db.UserGroupMemberships.Add(existing);
        }
        else
        {
            existing.UserDetailId = target.UserDetail?.Id ?? existing.UserDetailId;
            existing.RoomName = room.RoomName;
            existing.GroupName = DisplayName(groupName, existing.GroupName ?? room.RoomName);
            existing.IsActive = true;
            existing.RemovedAt = null;
        }

        await _db.SaveChangesAsync(cancellationToken);

        var dto = ToDto(existing);
        if (changed)
        {
            _events.Publish(new GroupMembershipUpdatedEvent(target.UserId, new[] { room.RoomJid }, "added"));
        }

        return new GroupMembershipChangeResult(changed, dto);
    }

    public async Task<GroupMembershipChangeResult> RemoveUserFromRoomAsync(
        string userId,
        string roomJidOrName,
        CancellationToken cancellationToken)
    {
        var room = NormalizeRoom(roomJidOrName);
        var target = await ResolveUserAsync(userId, cancellationToken);
        var existing = await _db.UserGroupMemberships
            .FirstOrDefaultAsync(x => x.UserId == target.UserId && x.RoomJid == room.RoomJid, cancellationToken);

        await _ejabberd.SetRoomAffiliationAsync(room.RoomName, EjabberdUserNode(target.UserId, target.UserDetail), "none", MucService());

        if (existing is null)
        {
            var missing = new GroupMembershipDto(target.UserId, room.RoomJid, room.RoomName, room.RoomName);
            return new GroupMembershipChangeResult(false, missing);
        }

        var changed = existing.IsActive;
        existing.IsActive = false;
        existing.RemovedAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        var dto = ToDto(existing);
        if (changed)
        {
            _events.Publish(new GroupMembershipUpdatedEvent(target.UserId, new[] { room.RoomJid }, "removed"));
        }

        return new GroupMembershipChangeResult(changed, dto);
    }

    public async Task<IReadOnlyList<GroupMembershipDto>> AssignDefaultRoomsAsync(string userId, CancellationToken cancellationToken)
    {
        var defaults = DefaultRooms();
        var memberships = new List<GroupMembershipDto>();
        foreach (var room in defaults)
        {
            var result = await AddUserToRoomAsync(userId, room, RoomDisplayFromJid(room), cancellationToken);
            memberships.Add(result.Membership);
        }

        return memberships;
    }

    private string Host() => _configuration["Ejabberd:Host"] ?? "localhost";

    private string MucService() => _configuration["Ejabberd:MucService"] ?? "conference";

    private IReadOnlyList<string> DefaultRooms()
    {
        var configured = _configuration.GetSection("Ejabberd:DefaultRooms")
            .GetChildren()
            .Select(x => x.Value)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x!)
            .ToArray();
        if (configured.Length > 0)
        {
            return configured;
        }

        return new[] { $"general@{MucService()}.{Host()}" };
    }

    private (string RoomName, string RoomJid) NormalizeRoom(string roomJidOrName)
    {
        var raw = (roomJidOrName ?? string.Empty).Trim();
        if (raw.Length == 0)
        {
            throw new ArgumentException("Room JID is required.", nameof(roomJidOrName));
        }

        var bare = raw.Split('/')[0];
        var roomName = bare.Contains('@', StringComparison.Ordinal) ? bare.Split('@')[0] : bare;
        roomName = roomName.Trim().ToLowerInvariant();
        var roomJid = $"{roomName}@{MucService()}.{Host()}".ToLowerInvariant();
        return (roomName, roomJid);
    }

    private static string EjabberdUserNode(string userId, UserDetail? userDetail)
    {
        return userDetail?.Id.ToString() ?? userId;
    }

    private async Task<(string UserId, UserDetail? UserDetail)> ResolveUserAsync(string userIdOrProfileId, CancellationToken cancellationToken)
    {
        var raw = (userIdOrProfileId ?? string.Empty).Trim();
        var userDetail = await _db.UserDetails
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.UserId == raw, cancellationToken);
        if (userDetail is not null)
        {
            return (userDetail.UserId, userDetail);
        }

        var numeric = raw.StartsWith("ej-", StringComparison.OrdinalIgnoreCase) ? raw[3..] : raw;
        if (int.TryParse(numeric, out var profileId))
        {
            userDetail = await _db.UserDetails
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == profileId, cancellationToken);
            if (userDetail is not null)
            {
                return (userDetail.UserId, userDetail);
            }
        }

        return (raw, null);
    }

    private static string DisplayName(string? requested, string fallback)
    {
        return string.IsNullOrWhiteSpace(requested) ? fallback : requested.Trim();
    }

    private static string RoomDisplayFromJid(string roomJid)
    {
        var node = roomJid.Split('@')[0];
        return string.IsNullOrWhiteSpace(node) ? roomJid : node;
    }

    private static GroupMembershipDto ToDto(UserGroupMembership membership)
    {
        return new GroupMembershipDto(
            membership.UserId,
            membership.RoomJid,
            membership.RoomName,
            membership.GroupName ?? membership.RoomName);
    }
}
