using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Commands;

public record UnfollowUserCommand(string FolloweeId) : IRequest;

public class UnfollowUserCommandHandler : IRequestHandler<UnfollowUserCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUserService;

    public UnfollowUserCommandHandler(IApplicationDbContext context, IUser currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task Handle(UnfollowUserCommand request, CancellationToken cancellationToken)
    {
        var followerId = _currentUserService.Id;

        if (string.IsNullOrEmpty(followerId))
        {
            throw new UnauthorizedAccessException();
        }

        var other = request.FolloweeId.Trim();
        var follow = await _context.UserFollows
            .FirstOrDefaultAsync(f => f.FollowerId == followerId && f.FolloweeId == other, cancellationToken);

        if (follow != null)
        {
            _context.UserFollows.Remove(follow);
            await _context.SaveChangesAsync(cancellationToken);
            return;
        }

        var pending = await _context.FollowRequests
            .FirstOrDefaultAsync(
                f => f.RequesterId == followerId && f.TargetUserId == other,
                cancellationToken);
        if (pending != null)
        {
            _context.FollowRequests.Remove(pending);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
