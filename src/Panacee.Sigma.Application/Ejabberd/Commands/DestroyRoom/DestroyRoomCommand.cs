using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Ejabberd.Commands.DestroyRoom;

public record DestroyRoomCommand(string RoomName, string MucService = "conference", string? AdminUser = null, string? AdminPass = null) : IRequest<bool>;

public class DestroyRoomCommandHandler : IRequestHandler<DestroyRoomCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;

    public DestroyRoomCommandHandler(IEjabberdService ejabberdService)
    {
        _ejabberdService = ejabberdService;
    }

    public async Task<bool> Handle(DestroyRoomCommand request, CancellationToken cancellationToken)
    {
        return await _ejabberdService.DestroyRoomAsync(request.RoomName, request.MucService, request.AdminUser, request.AdminPass);
    }
}
