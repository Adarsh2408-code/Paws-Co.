using System.Text;
using System.Text.Json;
using Panacee.Sigma.Application.Common.Interfaces;
using RabbitMQ.Client;

namespace Panacee.Sigma.Infrastructure.rabbitmq;

public class MediaPublisher : IMediaPublisher
{
    private readonly RabbitMqConnection _connection;

    public MediaPublisher(RabbitMqConnection connection)
    {
        _connection = connection;
    }

    public async Task PublishAsync(object job, string routingKey)
    {
        var connection = await _connection.GetConnectionAsync();
        using var channel = await connection.CreateChannelAsync();

        await channel.QueueDeclareAsync(
            queue: routingKey,
            durable: true,
            exclusive: false,
            autoDelete: false
        );

        var json = JsonSerializer.Serialize(job);
        var body = Encoding.UTF8.GetBytes(json);

        var properties = new BasicProperties
        {
            Persistent = true
        };

        await channel.BasicPublishAsync(
            exchange: string.Empty,
            routingKey: routingKey,
            mandatory: false,
            basicProperties: properties,
            body: body
        );
    }
}
