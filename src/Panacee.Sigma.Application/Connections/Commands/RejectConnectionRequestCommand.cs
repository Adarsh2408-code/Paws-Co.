using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Commands;

public record RejectConnectionRequestCommand(int RequestId) : IRequest;

public class RejectConnectionRequestCommandHandler : IRequestHandler<RejectConnectionRequestCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public RejectConnectionRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(RejectConnectionRequestCommand request, CancellationToken cancellationToken)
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
            return;

        row.Status = ConnectionRequestStatus.Rejected;
        row.RespondedUtc = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
