using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.FeatureFlags.Commands.SetFeatureFlag;

public record SetFeatureFlagCommand(string Key, bool IsEnabled, string? Description, string? UpdatedBy)
    : IRequest<bool>;

public class SetFeatureFlagCommandHandler : IRequestHandler<SetFeatureFlagCommand, bool>
{
    private readonly IFeatureFlagService _featureFlagService;

    public SetFeatureFlagCommandHandler(IFeatureFlagService featureFlagService)
    {
        _featureFlagService = featureFlagService;
    }

    public async Task<bool> Handle(SetFeatureFlagCommand request, CancellationToken cancellationToken)
    {
        await _featureFlagService.SetFlagAsync(
            request.Key,
            request.IsEnabled,
            request.UpdatedBy,
            cancellationToken);

        return true;
    }
}

public class SetFeatureFlagCommandValidator : AbstractValidator<SetFeatureFlagCommand>
{
    public SetFeatureFlagCommandValidator()
    {
        RuleFor(x => x.Key).NotEmpty().MaximumLength(100);
    }
}
