using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.OTP.Command;

public record ResetPasswordWithOtpCommand(string Email, string Code, string NewPassword) : IRequest<bool>;

public class ResetPasswordWithOtpHandler : IRequestHandler<ResetPasswordWithOtpCommand, bool>
{
    private readonly IIdentityService _identityService;

    public ResetPasswordWithOtpHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<bool> Handle(ResetPasswordWithOtpCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.ResetPasswordWithOtpAsync(request.Email, request.Code, request.NewPassword);
    }
}
