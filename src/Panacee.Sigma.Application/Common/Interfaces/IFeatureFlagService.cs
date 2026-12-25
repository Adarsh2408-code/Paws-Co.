using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IFeatureFlagService
{
    Task<bool> IsEnabledAsync(string key, CancellationToken cancellationToken = default);

    Task<IDictionary<string, bool>> GetAllFlagsAsync(CancellationToken cancellationToken = default);

    Task<FeatureFlag?> GetFlagAsync(string key, CancellationToken cancellationToken = default);

    Task SetFlagAsync(string key, bool isEnabled, string? updatedBy, CancellationToken cancellationToken = default);
}
