using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Ejabberd.Commands.ChangePassword;

public record ChangePasswordCommand(string Username, string NewPassword, string? AdminUser = null, string? AdminPass = null) : IRequest<bool>;

public class ChangePasswordCommandHandler : IRequestHandler<ChangePasswordCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;

    public ChangePasswordCommandHandler(IEjabberdService ejabberdService)
    {
        _ejabberdService = ejabberdService;
    }

    public async Task<bool> Handle(ChangePasswordCommand request, CancellationToken cancellationToken)
    {
        return await _ejabberdService.ChangePasswordAsync(request.Username, request.NewPassword, request.AdminUser, request.AdminPass);
    }
}
