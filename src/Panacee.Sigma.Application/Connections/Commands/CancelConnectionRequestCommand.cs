using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Commands;

public record CancelConnectionRequestCommand(int RequestId) : IRequest;

public class CancelConnectionRequestCommandHandler : IRequestHandler<CancelConnectionRequestCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public CancelConnectionRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(CancelConnectionRequestCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var row = await _context.ConnectionRequests
            .FirstOrDefaultAsync(r => r.Id == request.RequestId, cancellationToken)
            ?? throw new InvalidOperationException("Request not found.");

        if (row.RequesterId != me)
            throw new UnauthorizedAccessException();

        if (row.Status != ConnectionRequestStatus.Pending)
            return;

        _context.ConnectionRequests.Remove(row);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
