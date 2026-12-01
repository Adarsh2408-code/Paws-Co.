namespace Panacee.Sigma.Application.UserPreferences.Commands.ReplaceMyUserInterests;

public class ReplaceMyUserInterestsCommandValidator : AbstractValidator<ReplaceMyUserInterestsCommand>
{
    public ReplaceMyUserInterestsCommandValidator()
    {
        RuleFor(x => x.InterestKeys.Count).LessThanOrEqualTo(100);
        RuleForEach(x => x.InterestKeys).MaximumLength(200);
    }
}
