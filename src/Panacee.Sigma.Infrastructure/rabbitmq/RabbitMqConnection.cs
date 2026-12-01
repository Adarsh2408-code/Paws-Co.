using Microsoft.Extensions.Configuration;
using RabbitMQ.Client;

namespace Panacee.Sigma.Infrastructure.rabbitmq;

public class RabbitMqConnection : IDisposable
{
    private readonly ConnectionFactory _factory;
    private IConnection? _connection;

    public RabbitMqConnection(IConfiguration configuration)
    {
        _factory = new ConnectionFactory()
        {
            HostName = configuration["RabbitMQ:HostName"] ?? "localhost",
            UserName = configuration["RabbitMQ:UserName"] ?? "guest",
            Password = configuration["RabbitMQ:Password"] ?? "guest",
            Port = int.TryParse(configuration["RabbitMQ:Port"], out var p) ? p : 5672,
            AutomaticRecoveryEnabled = true 
        };
    }

    public async Task<IConnection> GetConnectionAsync()
    {
        if (_connection == null || !_connection.IsOpen)
        {
            _connection = await _factory.CreateConnectionAsync();
        }
        return _connection;
    }

    public void Dispose()
    {
        _connection?.Dispose();
    }
}
