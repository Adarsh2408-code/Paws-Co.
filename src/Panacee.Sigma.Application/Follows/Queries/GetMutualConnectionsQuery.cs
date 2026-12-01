using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Social;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record MutualConnectionDto
{
    public required string UserId { get; init; }
    public required string UserName { get; init; }
    public required string FullName { get; init; }
    public string? ProfileImage { get; init; }
}

public record GetMutualConnectionsQuery(string TargetUserId) : IRequest<List<MutualConnectionDto>>;

public class GetMutualConnectionsQueryHandler : IRequestHandler<GetMutualConnectionsQuery, List<MutualConnectionDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetMutualConnectionsQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<MutualConnectionDto>> Handle(GetMutualConnectionsQuery request, CancellationToken cancellationToken)
    {
        var me = _currentUser.Id;
        if (string.IsNullOrWhiteSpace(me))
            return [];

        if (me == request.TargetUserId)
            return [];

        if (await SocialGraph.IsEitherBlockedAsync(_context, me, request.TargetUserId, cancellationToken))
            return [];

        var myFollowees = await _context.UserFollows
            .AsNoTracking()
            .Where(f => f.FollowerId == me)
            .Select(f => f.FolloweeId)
            .ToListAsync(cancellationToken);

        var targetFollowees = await _context.UserFollows
            .AsNoTracking()
            .Where(f => f.FollowerId == request.TargetUserId)
            .Select(f => f.FolloweeId)
            .ToListAsync(cancellationToken);

        var followMutual = myFollowees.Intersect(targetFollowees).ToHashSet();

        var myConn = await SocialGraph.GetConnectedUserIdSetAsync(_context, me, cancellationToken);
        var targetConn = await SocialGraph.GetConnectedUserIdSetAsync(_context, request.TargetUserId, cancellationToken);
        var connMutual = myConn.Intersect(targetConn).ToHashSet();
        connMutual.Remove(me);
        connMutual.Remove(request.TargetUserId);

        var mutualUserIds = followMutual
            .Concat(connMutual)
            .Where(uid => uid != me && uid != request.TargetUserId)
            .Distinct()
            .ToList();

        return await _context.UserDetails
            .AsNoTracking()
            .Where(u => mutualUserIds.Contains(u.UserId))
            .OrderBy(u => u.UserName)
            .Select(u => new MutualConnectionDto
            {
                UserId = u.UserId,
                UserName = u.UserName,
                FullName = u.FullName,
                ProfileImage = u.ProfileImage
            })
            .Take(25)
            .ToListAsync(cancellationToken);
    }
}
