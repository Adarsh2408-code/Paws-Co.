using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Ejabberd.Commands.AddContact;

public record AddContactCommand(string LocalUser, string RemoteUser, string Nickname, string? AdminUser = null, string? AdminPass = null) : IRequest<bool>;

public class AddContactCommandHandler : IRequestHandler<AddContactCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;

    public AddContactCommandHandler(IEjabberdService ejabberdService)
    {
        _ejabberdService = ejabberdService;
    }

    public async Task<bool> Handle(AddContactCommand request, CancellationToken cancellationToken)
    {
        return await _ejabberdService.AddRosterItemAsync(request.LocalUser, request.RemoteUser, request.Nickname, "Friends", request.AdminUser, request.AdminPass);
    }
}
