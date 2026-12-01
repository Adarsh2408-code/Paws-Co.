using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.OTP.Command;
public record VerifyEmailOtpCommand(string Email, string Code) : IRequest<bool>;

public class VerifyEmailOtpHandler : IRequestHandler<VerifyEmailOtpCommand, bool>
{
    private readonly IIdentityService _identityService;

    public VerifyEmailOtpHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<bool> Handle(VerifyEmailOtpCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.VerifyEmailOtpAsync(request.Email, request.Code);
    }
}
