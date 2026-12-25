using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Infrastructure.Services.Outbox;

public class OutboxDispatcherService : BackgroundService
{
    public const int BatchSize = 50;
    public const int MaxRetries = 5;

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<OutboxDispatcherService> _logger;

    public OutboxDispatcherService(IServiceScopeFactory scopeFactory, ILogger<OutboxDispatcherService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<IApplicationDbContext>();
                await ProcessBatchAsync(db, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                _logger.LogError(ex, "Error in OutboxDispatcherService loop.");
            }

            try
            {
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    public static async Task<int> ProcessBatchAsync(IApplicationDbContext db, CancellationToken ct = default)
    {
        var pending = await db.OutboxEvents
            .Where(e => !e.IsProcessed && e.RetryCount < MaxRetries)
            .OrderBy(e => e.Id)
            .Take(BatchSize)
            .ToListAsync(ct);

        var processed = 0;
        foreach (var evt in pending)
        {
            try
            {
                evt.IsProcessed = true;
                evt.ProcessedAt = DateTimeOffset.UtcNow;
                evt.LastError = null;
                processed++;
            }
            catch (Exception ex)
            {
                evt.RetryCount++;
                evt.LastError = ex.Message;
            }
        }

        if (pending.Count > 0)
            await db.SaveChangesAsync(ct);

        return processed;
    }
}
