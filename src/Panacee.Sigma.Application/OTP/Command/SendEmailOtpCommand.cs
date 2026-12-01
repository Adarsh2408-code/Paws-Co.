using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.OTP.Command;
public record SendEmailOtpCommand(string Email) : IRequest<bool>;

public class SendEmailOtpHandler : IRequestHandler<SendEmailOtpCommand, bool>
{
    private readonly IIdentityService _identityService;

    public SendEmailOtpHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<bool> Handle(SendEmailOtpCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.SendEmailOtpAsync(request.Email);
    }
}
