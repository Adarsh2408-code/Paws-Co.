using FluentValidation;

namespace Panacee.Sigma.Application.Auth.Commands;

public class ResetPasswordWithOtpForCurrentUserCommandValidator : AbstractValidator<ResetPasswordWithOtpForCurrentUserCommand>
{
    public ResetPasswordWithOtpForCurrentUserCommandValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MinimumLength(4).MaximumLength(32);
        RuleFor(x => x.NewPassword).NotEmpty().MinimumLength(6);
    }
}
