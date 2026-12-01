using System.Collections.Concurrent;
using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;

namespace Panacee.Sigma.Infrastructure.Services.Chat;

/// <summary>
/// In-memory poll queue for mobile chat. Delivery is driven by Ejabberd HTTP (<see cref="SendMessageCommand"/> enqueue)
/// and is not tied to a server-side XMPP client.
/// </summary>
public sealed class EjabberdPollChatService : IChatService
{
    private readonly ILogger<EjabberdPollChatService> _logger;
    private readonly IUser _currentUser;
    private readonly ConcurrentDictionary<string, List<ChatMessage>> _messagesByUserId = new();

    public EjabberdPollChatService(ILogger<EjabberdPollChatService> logger, IUser currentUser)
    {
        _logger = logger;
        _currentUser = currentUser;
    }

    public void ConnectAndLogin(string username, string password, string? toUsername = null, string? initialMessage = null)
    {
        _logger.LogInformation(
            "Chat connect acknowledged for XMPP node {Username} (Ejabberd registration is handled by the API; no server XMPP session).",
            username);

        if (!string.IsNullOrEmpty(toUsername) && !string.IsNullOrEmpty(initialMessage))
        {
            _logger.LogWarning(
                "Connect requested initial message to {ToUser}; use POST /Chat/message-ejabberd or /Chat/send instead.",
                toUsername);
        }
    }

    public List<ChatMessage> GetReceivedMessages()
    {
        var userId = _currentUser.Id;
        if (string.IsNullOrEmpty(userId))
        {
            return new List<ChatMessage>();
        }

        if (_messagesByUserId.TryGetValue(userId, out var userMessages))
        {
            lock (userMessages)
            {
                var copy = userMessages.ToList();
                userMessages.Clear();
                return copy;
            }
        }

        return new List<ChatMessage>();
    }

    public void EnqueueInboundDeliveryForUser(string recipientAspNetUserId, ChatMessage message)
    {
        if (string.IsNullOrEmpty(recipientAspNetUserId) || string.IsNullOrEmpty(message.Body))
        {
            return;
        }

        var userMessages = _messagesByUserId.GetOrAdd(recipientAspNetUserId, _ => new List<ChatMessage>());
        lock (userMessages)
        {
            if (IsRecentDuplicate(userMessages, message))
            {
                return;
            }

            userMessages.Add(message);
        }
    }

    private static bool IsRecentDuplicate(List<ChatMessage> existing, ChatMessage incoming)
    {
        if (existing.Count == 0)
        {
            return false;
        }

        var incomingFrom = BareJid(incoming.From);
        var window = TimeSpan.FromSeconds(12);
        var take = Math.Min(12, existing.Count);
        for (var i = existing.Count - take; i < existing.Count; i++)
        {
            var prev = existing[i];
            if (!string.Equals(prev.Body, incoming.Body, StringComparison.Ordinal))
            {
                continue;
            }

            if (!string.Equals(BareJid(prev.From), incomingFrom, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            if ((incoming.Timestamp - prev.Timestamp).Duration() <= window)
            {
                return true;
            }
        }

        return false;
    }

    private static string BareJid(string? jid)
    {
        var s = (jid ?? string.Empty).Trim();
        if (s.Length == 0)
        {
            return string.Empty;
        }

        var slash = s.IndexOf('/');
        if (slash >= 0)
        {
            s = s[..slash];
        }

        return s;
    }
}
