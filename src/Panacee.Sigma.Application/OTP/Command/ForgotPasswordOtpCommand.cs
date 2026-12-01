using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.OTP.Command;

public record ForgotPasswordOtpCommand(string Email) : IRequest<bool>;

public class ForgotPasswordOtpHandler : IRequestHandler<ForgotPasswordOtpCommand, bool>
{
    private readonly IIdentityService _identityService;

    public ForgotPasswordOtpHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<bool> Handle(ForgotPasswordOtpCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.ForgotPasswordOtpAsync(request.Email);
    }
}
