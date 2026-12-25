using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace Panacee.Sigma.Infrastructure.Services.FeatureFlags;

public class FeatureFlagService : IFeatureFlagService
{
    private readonly IApplicationDbContext _context;
    private readonly IMemoryCache _cache;
    private readonly ILogger<FeatureFlagService> _logger;

    private const string CacheKey = "FeatureFlags:All";

    public FeatureFlagService(
        IApplicationDbContext context,
        IMemoryCache cache,
        ILogger<FeatureFlagService> logger)
    {
        _context = context;
        _cache = cache;
        _logger = logger;
    }

    public async Task<bool> IsEnabledAsync(string key, CancellationToken cancellationToken = default)
    {
        var flags = await GetAllFlagsAsync(cancellationToken);
        return flags.TryGetValue(key, out var enabled) && enabled;
    }

    public async Task<IDictionary<string, bool>> GetAllFlagsAsync(CancellationToken cancellationToken = default)
    {
        if (_cache.TryGetValue(CacheKey, out IDictionary<string, bool>? cached) && cached is not null)
        {
            return cached;
        }

        var flags = await _context.FeatureFlags
            .AsNoTracking()
            .ToDictionaryAsync(f => f.Key, f => f.IsEnabled, cancellationToken);

        var cacheEntryOptions = new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5),
            Priority = CacheItemPriority.Normal
        };

        _cache.Set(CacheKey, flags, cacheEntryOptions);
        return flags;
    }

    public async Task<FeatureFlag?> GetFlagAsync(string key, CancellationToken cancellationToken = default)
    {
        return await _context.FeatureFlags
            .AsNoTracking()
            .FirstOrDefaultAsync(f => f.Key == key, cancellationToken);
    }

    public async Task SetFlagAsync(string key, bool isEnabled, string? updatedBy, CancellationToken cancellationToken = default)
    {
        var flag = await _context.FeatureFlags.FirstOrDefaultAsync(f => f.Key == key, cancellationToken);

        if (flag is null)
        {
            flag = new FeatureFlag
            {
                Key = key,
                IsEnabled = isEnabled,
                UpdatedBy = updatedBy,
                Created = DateTimeOffset.UtcNow,
                CreatedBy = updatedBy,
                LastModified = DateTimeOffset.UtcNow,
                LastModifiedBy = updatedBy
            };
            _context.FeatureFlags.Add(flag);
        }
        else
        {
            flag.IsEnabled = isEnabled;
            flag.LastModified = DateTimeOffset.UtcNow;
            flag.LastModifiedBy = updatedBy;
            if (!string.IsNullOrWhiteSpace(updatedBy))
            {
                flag.Description = flag.Description;
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        _cache.Remove(CacheKey);
        _logger.LogInformation("Feature flag {Key} set to {IsEnabled} by {UpdatedBy}", key, isEnabled, updatedBy);
    }
}
