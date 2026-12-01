namespace Panacee.Sigma.Application.UserPreferences.Commands.PatchMyUserPreferences;

public class PatchMyUserPreferencesCommandValidator : AbstractValidator<PatchMyUserPreferencesCommand>
{
    public PatchMyUserPreferencesCommandValidator()
    {
        RuleFor(x => x.Language).MaximumLength(32).When(x => x.Language is not null);
        RuleFor(x => x.TimeZoneId).MaximumLength(128).When(x => x.TimeZoneId is not null);
        RuleFor(x => x.Theme).MaximumLength(32).When(x => x.Theme is not null);
    }
}
