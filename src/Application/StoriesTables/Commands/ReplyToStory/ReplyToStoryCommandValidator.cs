namespace Panacee.Sigma.Application.StoriesTables.Commands.ReplyToStory;

public class ReplyToStoryCommandValidator : AbstractValidator<ReplyToStoryCommand>
{
    public ReplyToStoryCommandValidator()
    {
        RuleFor(v => v.StoryId)
            .GreaterThan(0);

        RuleFor(v => v.Message)
            .NotEmpty()
            .MaximumLength(500);
    }
}
