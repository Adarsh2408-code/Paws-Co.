using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Panacee.Sigma.Application.Ejabberd.Commands.SendMessage;

public record SendMessageCommand(string FromUser, string ToUser, string Subjects, string Message, string? AdminUser = null, string? AdminPass = null) : IRequest<bool>;

public class SendMessageCommandHandler : IRequestHandler<SendMessageCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;
    private readonly IApplicationDbContext _db;
    private readonly IConfiguration _configuration;
    private readonly IChatService _chatService;

    public SendMessageCommandHandler(
        IEjabberdService ejabberdService,
        IApplicationDbContext db,
        IConfiguration configuration,
        IChatService chatService)
    {
        _ejabberdService = ejabberdService;
        _db = db;
        _configuration = configuration;
        _chatService = chatService;
    }

    public async Task<bool> Handle(SendMessageCommand request, CancellationToken cancellationToken)
    {
        var ok = await _ejabberdService.SendMessageAsync(
            request.FromUser,
            request.ToUser,
            request.Subjects,
            request.Message,
            request.AdminUser,
            request.AdminPass);

        if (ok)
        {
            await TryEnqueueForRecipientPollAsync(request, cancellationToken);
        }

        return ok;
    }

    /// <summary>Maps profile-id-based stanzas to JWT users so GET /Chat/messages can return traffic without relying on c2s.</summary>
    private async Task TryEnqueueForRecipientPollAsync(SendMessageCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.ToUser) || string.IsNullOrWhiteSpace(request.Message))
        {
            return;
        }

        if (string.Equals(request.Subjects, "groupchat", StringComparison.OrdinalIgnoreCase))
        {
            await TryEnqueueGroupChatForMembersAsync(request, cancellationToken);
            return;
        }

        if (request.ToUser.Contains("conference", StringComparison.OrdinalIgnoreCase))
        {
            await TryEnqueueGroupChatForMembersAsync(request, cancellationToken);
            return;
        }

        var toNode = request.ToUser.Contains('@', StringComparison.Ordinal) ? request.ToUser.Split('@')[0] : request.ToUser;
        if (string.IsNullOrEmpty(toNode) || !int.TryParse(toNode, out var recipientProfileId))
        {
            return;
        }

        var fromNode = request.FromUser.Contains('@', StringComparison.Ordinal) ? request.FromUser.Split('@')[0] : request.FromUser;
        if (string.IsNullOrEmpty(fromNode) || !int.TryParse(fromNode, out _))
        {
            return;
        }

        var recipient = await _db.UserDetails
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == recipientProfileId, cancellationToken);
        if (recipient == null || string.IsNullOrEmpty(recipient.UserId))
        {
            return;
        }

        var host = _configuration["Ejabberd:Host"] ?? "localhost";
        var fromJid = request.FromUser.Contains('@') ? request.FromUser : $"{fromNode}@{host}";
        var toJid = request.ToUser.Contains('@') ? request.ToUser : $"{toNode}@{host}";

        var id = Guid.NewGuid().ToString("N");
        _chatService.EnqueueInboundDeliveryForUser(
            recipient.UserId,
            new ChatMessage(id, fromJid, toJid, request.Message, DateTime.UtcNow));
    }

    private async Task TryEnqueueGroupChatForMembersAsync(SendMessageCommand request, CancellationToken cancellationToken)
    {
        var roomJid = NormalizeRoomJid(request.ToUser);
        if (string.IsNullOrEmpty(roomJid))
        {
            return;
        }

        var fromNode = request.FromUser.Contains('@', StringComparison.Ordinal) ? request.FromUser.Split('@')[0] : request.FromUser;
        var senderProfileId = int.TryParse(fromNode, out var parsedSenderProfileId) ? parsedSenderProfileId : (int?)null;
        var senderUserId = senderProfileId is null
            ? null
            : await _db.UserDetails
                .AsNoTracking()
                .Where(u => u.Id == senderProfileId.Value)
                .Select(u => u.UserId)
                .FirstOrDefaultAsync(cancellationToken);

        var recipientUserIds = await _db.UserGroupMemberships
            .AsNoTracking()
            .Where(x => x.IsActive && x.RoomJid == roomJid)
            .Select(x => x.UserId)
            .Distinct()
            .ToListAsync(cancellationToken);

        if (recipientUserIds.Count == 0)
        {
            return;
        }

        var fromRoomOccupantJid = $"{roomJid}/{fromNode}";
        foreach (var recipientUserId in recipientUserIds)
        {
            if (!string.IsNullOrEmpty(senderUserId) &&
                string.Equals(recipientUserId, senderUserId, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            _chatService.EnqueueInboundDeliveryForUser(
                recipientUserId,
                new ChatMessage(Guid.NewGuid().ToString("N"), fromRoomOccupantJid, roomJid, request.Message, DateTime.UtcNow));
        }
    }

    private string NormalizeRoomJid(string toUser)
    {
        var raw = (toUser ?? string.Empty).Trim();
        if (raw.Length == 0)
        {
            return string.Empty;
        }

        var bare = raw.Split('/')[0];
        var roomName = bare.Contains('@', StringComparison.Ordinal) ? bare.Split('@')[0] : bare;
        if (string.IsNullOrWhiteSpace(roomName))
        {
            return string.Empty;
        }

        var host = _configuration["Ejabberd:Host"] ?? "localhost";
        var mucService = _configuration["Ejabberd:MucService"] ?? "conference";
        return $"{roomName.Trim().ToLowerInvariant()}@{mucService}.{host}".ToLowerInvariant();
    }
}
