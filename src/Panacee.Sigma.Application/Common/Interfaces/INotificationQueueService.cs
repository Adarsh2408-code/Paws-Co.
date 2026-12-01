using Panacee.Sigma.Application.Common.Models;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface INotificationQueueService
{
    Task PublishAsync(NotificationMessageDto notification, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<NotificationMessageDto>> ConsumeForUserAsync(
        string receiverUserId,
        int maxMessages,
        CancellationToken cancellationToken = default);
}
