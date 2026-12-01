using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Commands;

public record RemoveConnectionCommand(string OtherUserId) : IRequest;

public class RemoveConnectionCommandHandler : IRequestHandler<RemoveConnectionCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public RemoveConnectionCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(RemoveConnectionCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var other = request.OtherUserId.Trim();
        var row = await _context.ConnectionRequests
            .FirstOrDefaultAsync(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                ((r.RequesterId == me && r.TargetUserId == other) ||
                 (r.RequesterId == other && r.TargetUserId == me)), cancellationToken);

        if (row == null)
            return;

        _context.ConnectionRequests.Remove(row);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
