using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Commands;

public record AcceptConnectionRequestCommand(int RequestId) : IRequest;

public class AcceptConnectionRequestCommandHandler : IRequestHandler<AcceptConnectionRequestCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public AcceptConnectionRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(AcceptConnectionRequestCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var row = await _context.ConnectionRequests
            .FirstOrDefaultAsync(r => r.Id == request.RequestId, cancellationToken)
            ?? throw new InvalidOperationException("Request not found.");

        if (row.TargetUserId != me)
            throw new UnauthorizedAccessException();

        if (row.Status != ConnectionRequestStatus.Pending)
            throw new InvalidOperationException("This request is no longer pending.");

        row.Status = ConnectionRequestStatus.Accepted;
        row.RespondedUtc = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
