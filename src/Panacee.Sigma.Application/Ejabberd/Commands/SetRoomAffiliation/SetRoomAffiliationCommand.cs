using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Ejabberd.Commands.SetRoomAffiliation;

public record SetRoomAffiliationCommand(string RoomName, string UserJid, string Affiliation, string MucService = "conference", string? AdminUser = null, string? AdminPass = null) : IRequest<bool>;

public class SetRoomAffiliationCommandHandler : IRequestHandler<SetRoomAffiliationCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;

    public SetRoomAffiliationCommandHandler(IEjabberdService ejabberdService)
    {
        _ejabberdService = ejabberdService;
    }

    public async Task<bool> Handle(SetRoomAffiliationCommand request, CancellationToken cancellationToken)
    {
        return await _ejabberdService.SetRoomAffiliationAsync(request.RoomName, request.UserJid, request.Affiliation, request.MucService, request.AdminUser, request.AdminPass);
    }
}
