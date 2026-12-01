namespace Panacee.Sigma.Application.StoriesTables.Commands.PatchStoriesTable;

public class PatchStoriesTableCommandValidator : AbstractValidator<PatchStoriesTableCommand>
{
    public PatchStoriesTableCommandValidator()
    {
        RuleFor(v => v.Id)
            .GreaterThan(0);

        RuleFor(v => v.Replies)
            .GreaterThanOrEqualTo(0)
            .When(v => v.Replies.HasValue);

        RuleFor(v => v.ViewersId)
            .MaximumLength(8000)
            .When(v => v.ViewersId != null);

        RuleFor(v => v.Reaction)
            .MaximumLength(8000)
            .When(v => v.Reaction != null);
    }
}
