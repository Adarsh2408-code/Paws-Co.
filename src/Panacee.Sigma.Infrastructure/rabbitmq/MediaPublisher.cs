using System.Text;
using System.Text.Json;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Media;
using RabbitMQ.Client;

namespace Panacee.Sigma.Infrastructure.rabbitmq;

public class MediaPublisher : IMediaPublisher
{
    private readonly RabbitMqConnection _connection;

    public MediaPublisher(RabbitMqConnection connection)
    {
        _connection = connection;
    }

    public static IDictionary<string, object?> BuildProcessQueueArguments() =>
        new Dictionary<string, object?>
        {
            ["x-dead-letter-exchange"] = MediaQueueConstants.DeadLetterExchange,
            ["x-dead-letter-routing-key"] = MediaQueueConstants.DeadLetterRoutingKey
        };

    public async Task PublishAsync(object job, string routingKey = MediaQueueConstants.ProcessQueue)
    {
        var targetQueue = string.IsNullOrWhiteSpace(routingKey)
            ? MediaQueueConstants.ProcessQueue
            : routingKey;

        var connection = await _connection.GetConnectionAsync();
        await using var channel = await connection.CreateChannelAsync();

        await DeclareTopologyAsync(channel, targetQueue);

        var json = JsonSerializer.Serialize(job);
        var body = Encoding.UTF8.GetBytes(json);

        var properties = new BasicProperties
        {
            Persistent = true,
            DeliveryMode = DeliveryModes.Persistent,
            ContentType = "application/json"
        };

        await channel.BasicPublishAsync(
            exchange: string.Empty,
            routingKey: targetQueue,
            mandatory: true,
            basicProperties: properties,
            body: body
        );
    }

    public static async Task DeclareTopologyAsync(IChannel channel, string queueName = MediaQueueConstants.ProcessQueue)
    {
        await channel.ExchangeDeclareAsync(
            exchange: MediaQueueConstants.DeadLetterExchange,
            type: ExchangeType.Direct,
            durable: true,
            autoDelete: false
        );

        await channel.QueueDeclareAsync(
            queue: MediaQueueConstants.DeadLetterQueue,
            durable: true,
            exclusive: false,
            autoDelete: false
        );

        await channel.QueueBindAsync(
            queue: MediaQueueConstants.DeadLetterQueue,
            exchange: MediaQueueConstants.DeadLetterExchange,
            routingKey: MediaQueueConstants.DeadLetterRoutingKey
        );

        await channel.QueueDeclareAsync(
            queue: queueName,
            durable: true,
            exclusive: false,
            autoDelete: false,
            arguments: BuildProcessQueueArguments()
        );
    }
}
