using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record CheckIsFollowingQuery(string FolloweeId) : IRequest<bool>;

public class CheckIsFollowingQueryHandler : IRequestHandler<CheckIsFollowingQuery, bool>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUserService;

    public CheckIsFollowingQueryHandler(IApplicationDbContext context, IUser currentUserService)
    {
        _context = context;
        _currentUserService = currentUserService;
    }

    public async Task<bool> Handle(CheckIsFollowingQuery request, CancellationToken cancellationToken)
    {
        var followerId = _currentUserService.Id;

        if (string.IsNullOrEmpty(followerId))
        {
            return false;
        }

        return await _context.UserFollows
            .AnyAsync(f => f.FollowerId == followerId && f.FolloweeId == request.FolloweeId, cancellationToken);
    }
}
