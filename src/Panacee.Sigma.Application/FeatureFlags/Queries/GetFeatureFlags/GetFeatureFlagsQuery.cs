using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.FeatureFlags.Queries.GetFeatureFlags;

public record GetFeatureFlagsQuery() : IRequest<IDictionary<string, bool>>;

public class GetFeatureFlagsQueryHandler : IRequestHandler<GetFeatureFlagsQuery, IDictionary<string, bool>>
{
    private readonly IFeatureFlagService _featureFlagService;

    public GetFeatureFlagsQueryHandler(IFeatureFlagService featureFlagService)
    {
        _featureFlagService = featureFlagService;
    }

    public async Task<IDictionary<string, bool>> Handle(GetFeatureFlagsQuery request, CancellationToken cancellationToken)
    {
        return await _featureFlagService.GetAllFlagsAsync(cancellationToken);
    }
}
