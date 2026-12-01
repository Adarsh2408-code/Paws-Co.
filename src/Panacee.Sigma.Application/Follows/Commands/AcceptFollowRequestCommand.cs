using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Commands;

public record AcceptFollowRequestCommand(int RequestId) : IRequest;

public class AcceptFollowRequestCommandHandler : IRequestHandler<AcceptFollowRequestCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public AcceptFollowRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(AcceptFollowRequestCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
        {
            throw new UnauthorizedAccessException();
        }

        var row = await _context.FollowRequests
            .FirstOrDefaultAsync(r => r.Id == request.RequestId, cancellationToken)
            ?? throw new InvalidOperationException("Request not found.");

        if (row.TargetUserId != me)
        {
            throw new UnauthorizedAccessException();
        }

        if (await _context.UserFollows
                .AnyAsync(f => f.FollowerId == row.RequesterId && f.FolloweeId == row.TargetUserId, cancellationToken))
        {
            _context.FollowRequests.Remove(row);
            await _context.SaveChangesAsync(cancellationToken);
            return;
        }

        _context.FollowRequests.Remove(row);
        _context.UserFollows.Add(
            new UserFollow
            {
                FollowerId = row.RequesterId,
                FolloweeId = row.TargetUserId,
                CreatedAt = DateTime.UtcNow
            });
        await _context.SaveChangesAsync(cancellationToken);
    }
}
