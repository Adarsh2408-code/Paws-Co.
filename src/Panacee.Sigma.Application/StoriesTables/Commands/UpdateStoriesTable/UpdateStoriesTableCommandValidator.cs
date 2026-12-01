namespace Panacee.Sigma.Application.StoriesTables.Commands.UpdateStoriesTable;

public class UpdateStoriesTableCommandValidator : AbstractValidator<UpdateStoriesTableCommand>
{
    public UpdateStoriesTableCommandValidator()
    {
        RuleFor(v => v.Id)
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
