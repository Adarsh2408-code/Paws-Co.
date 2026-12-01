using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Auth.Commands;

public record SendPasswordResetOtpForCurrentUserCommand : IRequest;

public class SendPasswordResetOtpForCurrentUserCommandHandler : IRequestHandler<SendPasswordResetOtpForCurrentUserCommand>
{
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;

    public SendPasswordResetOtpForCurrentUserCommandHandler(IUser currentUser, IIdentityService identityService)
    {
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task Handle(SendPasswordResetOtpForCurrentUserCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUser.Id;
        if (string.IsNullOrEmpty(userId))
            throw new UnauthorizedAccessException();

        var email = await _identityService.GetEmailAsync(userId);
        if (string.IsNullOrWhiteSpace(email))
            throw new ApiException("No email on file for this account.", "EMAIL_MISSING", 400);

        var sent = await _identityService.ForgotPasswordOtpAsync(email);
        if (!sent)
            throw new ApiException("Could not send verification code. Try again later.", "OTP_SEND_FAILED", 400);
    }
}
