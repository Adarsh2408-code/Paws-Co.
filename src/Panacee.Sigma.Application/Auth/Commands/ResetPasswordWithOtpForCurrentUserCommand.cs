using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Auth.Commands;

public record ResetPasswordWithOtpForCurrentUserCommand(string Code, string NewPassword) : IRequest;

public class ResetPasswordWithOtpForCurrentUserCommandHandler : IRequestHandler<ResetPasswordWithOtpForCurrentUserCommand>
{
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;

    public ResetPasswordWithOtpForCurrentUserCommandHandler(IUser currentUser, IIdentityService identityService)
    {
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task Handle(ResetPasswordWithOtpForCurrentUserCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUser.Id;
        if (string.IsNullOrEmpty(userId))
            throw new UnauthorizedAccessException();

        var email = await _identityService.GetEmailAsync(userId);
        if (string.IsNullOrWhiteSpace(email))
            throw new ApiException("No email on file for this account.", "EMAIL_MISSING", 400);

        var code = request.Code.Trim();
        var newPassword = request.NewPassword.Trim();
        var ok = await _identityService.ResetPasswordWithOtpAsync(email, code, newPassword);
        if (!ok)
            throw new ApiException("Invalid or expired code, or password does not meet requirements.", "PASSWORD_RESET_FAILED", 400);
    }
}
