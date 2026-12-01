namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IChatService
{
    /// <summary>
    /// Legacy hook used when the app opens a chat session. Ejabberd registration is done via <c>IEjabberdService</c> in the connect endpoint; no server-side XMPP client is started.
    /// </summary>
    void ConnectAndLogin(string username, string password, string? toUsername = null, string? initialMessage = null);

    List<ChatMessage> GetReceivedMessages();

    /// <summary>
    /// Delivers a message to a user's in-memory poll queue (by ASP.NET user id from JWT <see cref="IUser.Id"/>).
    /// Used so GET /Chat/messages returns 1:1 traffic sent via Ejabberd HTTP.
    /// </summary>
    void EnqueueInboundDeliveryForUser(string recipientAspNetUserId, ChatMessage message);
}

public record ChatMessage(string Id, string From, string To, string Body, DateTime Timestamp);
