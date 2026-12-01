using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Ejabberd.Commands.RegisterUser;

public record RegisterUserCommand(string Username, string Password) : IRequest<bool>;

public class RegisterUserCommandHandler : IRequestHandler<RegisterUserCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;

    public RegisterUserCommandHandler(IEjabberdService ejabberdService)
    {
        _ejabberdService = ejabberdService;
    }

    public async Task<bool> Handle(RegisterUserCommand request, CancellationToken cancellationToken)
    {
        return await _ejabberdService.RegisterUserAsync(request.Username, request.Password);
    }
}
