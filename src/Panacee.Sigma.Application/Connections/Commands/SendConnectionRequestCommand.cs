using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Social;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Commands;

public record SendConnectionRequestCommand(string TargetUserId) : IRequest<int>;

public class SendConnectionRequestCommandHandler : IRequestHandler<SendConnectionRequestCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public SendConnectionRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<int> Handle(SendConnectionRequestCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var target = request.TargetUserId.Trim();
        if (me == target)
            throw new InvalidOperationException("You cannot connect with yourself.");

        if (await SocialGraph.IsEitherBlockedAsync(_context, me, target, cancellationToken))
            throw new InvalidOperationException("You cannot connect with this user.");

        if (await ConnectionHelpers.FindAcceptedAsync(_context, me, target, cancellationToken) != null)
            throw new InvalidOperationException("You are already connected.");

        var rejected = await _context.ConnectionRequests
            .Where(r =>
                r.Status == ConnectionRequestStatus.Rejected &&
                ((r.RequesterId == me && r.TargetUserId == target) ||
                 (r.RequesterId == target && r.TargetUserId == me)))
            .ToListAsync(cancellationToken);
        _context.ConnectionRequests.RemoveRange(rejected);

        var pendingOtherWay = await _context.ConnectionRequests
            .FirstOrDefaultAsync(r =>
                r.Status == ConnectionRequestStatus.Pending &&
                r.RequesterId == target &&
                r.TargetUserId == me, cancellationToken);

        if (pendingOtherWay != null)
            throw new InvalidOperationException("This user already sent you a request. Accept it from pending requests.");

        var pendingMine = await _context.ConnectionRequests
            .FirstOrDefaultAsync(r =>
                r.Status == ConnectionRequestStatus.Pending &&
                r.RequesterId == me &&
                r.TargetUserId == target, cancellationToken);

        if (pendingMine != null)
            return pendingMine.Id;

        var row = new ConnectionRequest
        {
            RequesterId = me,
            TargetUserId = target,
            Status = ConnectionRequestStatus.Pending,
            CreatedUtc = DateTime.UtcNow
        };

        _context.ConnectionRequests.Add(row);
        await _context.SaveChangesAsync(cancellationToken);
        return row.Id;
    }
}
