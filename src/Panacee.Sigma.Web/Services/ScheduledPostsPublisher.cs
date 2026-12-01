using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Web.Services;

/// <summary>Publishes scheduled draft posts when <see cref="Domain.Entities.Post.ScheduledForUtc"/> is reached.
/// </summary>
public sealed class ScheduledPostsPublisher : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ScheduledPostsPublisher> _logger;

    public ScheduledPostsPublisher(IServiceScopeFactory scopeFactory, ILogger<ScheduledPostsPublisher> logger)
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
                var now = DateTimeOffset.UtcNow;

                var due = await db.Posts
                    .Where(p => p.IsDraft && p.ScheduledForUtc != null && p.ScheduledForUtc <= now)
                    .ToListAsync(stoppingToken);

                if (due.Count > 0)
                {
                    foreach (var p in due)
                    {
                        p.IsDraft = false;
                    }

                    await db.SaveChangesAsync(stoppingToken);
                    _logger.LogInformation("Published {Count} scheduled post(s).", due.Count);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "ScheduledPostsPublisher tick failed.");
            }

            try
            {
                await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }
}
