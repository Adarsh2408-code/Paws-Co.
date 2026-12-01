using System.Text;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;

namespace Panacee.Sigma.Infrastructure.rabbitmq;

public class MediaConsumer
{
    private readonly RabbitMqConnection _connection;

    public MediaConsumer(RabbitMqConnection connection)
    {
        _connection = connection;
    }

    public async Task StartAsync(string queueName)
    {
        var connection = await _connection.GetConnectionAsync();
        var channel = await connection.CreateChannelAsync();

        await channel.QueueDeclareAsync(queue: queueName, durable: true, exclusive: false, autoDelete: false);

        await channel.BasicQosAsync(0, 1, false);

        var consumer = new AsyncEventingBasicConsumer(channel);

        consumer.ReceivedAsync += async (model, ea) =>
        {
            var body = ea.Body.ToArray();
            var message = Encoding.UTF8.GetString(body);

            Console.WriteLine($"Processing: {message}");

            // Logic for processing media would go here

            await channel.BasicAckAsync(ea.DeliveryTag, false);
        };

        await channel.BasicConsumeAsync(
            queue: queueName,
            autoAck: false,
            consumer: consumer
        );
    }
}
