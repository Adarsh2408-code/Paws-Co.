using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.FeatureFlags.Queries.GetFeatureFlag;

public record GetFeatureFlagQuery(string Key) : IRequest<bool?>;

public class GetFeatureFlagQueryHandler : IRequestHandler<GetFeatureFlagQuery, bool?>
{
    private readonly IFeatureFlagService _featureFlagService;

    public GetFeatureFlagQueryHandler(IFeatureFlagService featureFlagService)
    {
        _featureFlagService = featureFlagService;
    }

    public async Task<bool?> Handle(GetFeatureFlagQuery request, CancellationToken cancellationToken)
    {
        var flag = await _featureFlagService.GetFlagAsync(request.Key, cancellationToken);
        return flag?.IsEnabled;
    }
}
