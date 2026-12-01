using System.Text;
using System.Text.Json;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using RabbitMQ.Client;

namespace Panacee.Sigma.Infrastructure.rabbitmq;

public class NotificationQueueService : INotificationQueueService
{
    private const string QueueNamePrefix = "sigma.notifications.receiver.";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    private readonly RabbitMqConnection _connection;

    public NotificationQueueService(RabbitMqConnection connection)
    {
        _connection = connection;
    }

    public async Task PublishAsync(NotificationMessageDto notification, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(notification.ReceiverId))
            throw new ArgumentException("ReceiverId is required.", nameof(notification));

        var queue = QueueNameForReceiver(notification.ReceiverId);
        var connection = await _connection.GetConnectionAsync();
        using var channel = await connection.CreateChannelAsync(cancellationToken: cancellationToken);

        await channel.QueueDeclareAsync(
            queue: queue,
            durable: true,
            exclusive: false,
            autoDelete: false,
            cancellationToken: cancellationToken);

        var json = JsonSerializer.Serialize(notification, JsonOptions);
        var body = Encoding.UTF8.GetBytes(json);

        var properties = new BasicProperties { Persistent = true };

        await channel.BasicPublishAsync(
            exchange: string.Empty,
            routingKey: queue,
            mandatory: false,
            basicProperties: properties,
            body: body,
            cancellationToken: cancellationToken);
    }

    public async Task<IReadOnlyList<NotificationMessageDto>> ConsumeForUserAsync(
        string receiverUserId,
        int maxMessages,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(receiverUserId))
            return Array.Empty<NotificationMessageDto>();

        if (maxMessages < 1)
            return Array.Empty<NotificationMessageDto>();

        var queue = QueueNameForReceiver(receiverUserId);
        var connection = await _connection.GetConnectionAsync();
        using var channel = await connection.CreateChannelAsync(cancellationToken: cancellationToken);

        await channel.QueueDeclareAsync(
            queue: queue,
            durable: true,
            exclusive: false,
            autoDelete: false,
            cancellationToken: cancellationToken);

        var list = new List<NotificationMessageDto>();
        for (var i = 0; i < maxMessages; i++)
        {
            var result = await channel.BasicGetAsync(queue, autoAck: false, cancellationToken);
            if (result is null)
                break;

            try
            {
                var text = DecodeUtf8(result.Body);
                var dto = JsonSerializer.Deserialize<NotificationMessageDto>(text, JsonOptions);
                if (dto is not null)
                    list.Add(dto);
            }
            finally
            {
                await channel.BasicAckAsync(result.DeliveryTag, multiple: false, cancellationToken);
            }
        }

        return list;
    }

    private static string QueueNameForReceiver(string receiverId) => $"{QueueNamePrefix}{receiverId}";

    private static string DecodeUtf8(ReadOnlyMemory<byte> body) =>
        body.IsEmpty ? string.Empty : Encoding.UTF8.GetString(body.Span);
}
