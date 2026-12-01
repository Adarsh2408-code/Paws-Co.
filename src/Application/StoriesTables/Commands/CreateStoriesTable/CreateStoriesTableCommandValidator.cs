namespace Panacee.Sigma.Application.StoriesTables.Commands.CreateStoriesTable;

public class CreateStoriesTableCommandValidator : AbstractValidator<CreateStoriesTableCommand>
{
    public CreateStoriesTableCommandValidator()
    {
        RuleFor(v => v.PostId)
            .GreaterThan(0);

        RuleFor(v => v.Replies)
            .GreaterThanOrEqualTo(0);

        RuleFor(v => v.ViewersId)
            .MaximumLength(8000)
            .When(v => v.ViewersId != null);

        RuleFor(v => v.Reaction)
            .MaximumLength(8000)
            .When(v => v.Reaction != null);
    }
}
