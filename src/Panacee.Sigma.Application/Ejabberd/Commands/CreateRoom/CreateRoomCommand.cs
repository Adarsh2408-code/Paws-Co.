using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Ejabberd.Commands.CreateRoom;

public record CreateRoomCommand(string RoomName, string MucService = "conference", string? AdminUser = null, string? AdminPass = null) : IRequest<bool>;

public class CreateRoomCommandHandler : IRequestHandler<CreateRoomCommand, bool>
{
    private readonly IEjabberdService _ejabberdService;

    public CreateRoomCommandHandler(IEjabberdService ejabberdService)
    {
        _ejabberdService = ejabberdService;
    }

    public async Task<bool> Handle(CreateRoomCommand request, CancellationToken cancellationToken)
    {
        return await _ejabberdService.CreateRoomAsync(request.RoomName, request.MucService, request.AdminUser, request.AdminPass);
    }
}
