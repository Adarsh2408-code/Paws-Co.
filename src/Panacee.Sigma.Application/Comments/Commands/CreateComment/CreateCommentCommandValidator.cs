namespace Panacee.Sigma.Application.Comments.Commands.CreateComment;

public class CreateCommentCommandValidator : AbstractValidator<CreateCommentCommand>
{
    public CreateCommentCommandValidator()
    {
        RuleFor(v => v.PostId)
            .GreaterThan(0);

        RuleFor(v => v.Body)
            .NotEmpty()
            .MaximumLength(4000);
    }
}
