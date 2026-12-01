using FluentValidation;

namespace Panacee.Sigma.Application.UserDetails.Commands.DeleteMyAccount;

public class DeleteMyAccountCommandValidator : AbstractValidator<DeleteMyAccountCommand>
{
    public DeleteMyAccountCommandValidator()
    {
        RuleFor(x => x.CurrentPassword).NotEmpty();
    }
}
