using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Social.Commands;

public record BlockUserCommand(string BlockedUserId) : IRequest;

public class BlockUserCommandHandler : IRequestHandler<BlockUserCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public BlockUserCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(BlockUserCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var other = request.BlockedUserId.Trim();
        if (me == other)
            throw new InvalidOperationException("You cannot block yourself.");

        var exists = await _context.UserBlocks.AnyAsync(b => b.BlockerId == me && b.BlockedUserId == other, cancellationToken);
        if (exists)
            return;

        _context.UserBlocks.Add(new UserBlock
        {
            BlockerId = me,
            BlockedUserId = other,
            CreatedUtc = DateTime.UtcNow
        });

        // Remove follow edges both ways
        var follows = await _context.UserFollows
            .Where(f =>
                (f.FollowerId == me && f.FolloweeId == other) ||
                (f.FollowerId == other && f.FolloweeId == me))
            .ToListAsync(cancellationToken);
        _context.UserFollows.RemoveRange(follows);

        // Tear down connection
        var conns = await _context.ConnectionRequests
            .Where(r =>
                (r.RequesterId == me && r.TargetUserId == other) ||
                (r.RequesterId == other && r.TargetUserId == me))
            .ToListAsync(cancellationToken);
        _context.ConnectionRequests.RemoveRange(conns);

        var followReqs = await _context.FollowRequests
            .Where(r =>
                (r.RequesterId == me && r.TargetUserId == other) ||
                (r.RequesterId == other && r.TargetUserId == me))
            .ToListAsync(cancellationToken);
        _context.FollowRequests.RemoveRange(followReqs);

        await _context.SaveChangesAsync(cancellationToken);
    }
}
