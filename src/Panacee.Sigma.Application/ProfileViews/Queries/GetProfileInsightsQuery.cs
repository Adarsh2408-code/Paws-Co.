using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.ProfileViews.Queries;

public record ProfileInsightsDto(
    int ViewsLast7Days,
    int ViewsLast30Days,
    int UniqueViewersLast7Days,
    int ConnectionCount,
    int NewConnectionsLast30Days,
    int PendingIncomingCount,
    int FollowerCount,
    int FollowingCount);

public record GetProfileInsightsQuery : IRequest<ProfileInsightsDto>;

public class GetProfileInsightsQueryHandler : IRequestHandler<GetProfileInsightsQuery, ProfileInsightsDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetProfileInsightsQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<ProfileInsightsDto> Handle(GetProfileInsightsQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var now = DateTime.UtcNow;
        var d7 = now.AddDays(-7);
        var d30 = now.AddDays(-30);

        var views7 = await _context.ProfileViews
            .AsNoTracking()
            .CountAsync(v => v.ProfileUserId == me && v.ViewedUtc >= d7, cancellationToken);

        var views30 = await _context.ProfileViews
            .AsNoTracking()
            .CountAsync(v => v.ProfileUserId == me && v.ViewedUtc >= d30, cancellationToken);

        var unique7 = await _context.ProfileViews
            .AsNoTracking()
            .Where(v => v.ProfileUserId == me && v.ViewedUtc >= d7)
            .Select(v => v.ViewerId)
            .Distinct()
            .CountAsync(cancellationToken);

        var connCount = await _context.ConnectionRequests
            .AsNoTracking()
            .CountAsync(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                (r.RequesterId == me || r.TargetUserId == me), cancellationToken);

        var pendingIn = await _context.ConnectionRequests
            .AsNoTracking()
            .CountAsync(r =>
                r.Status == ConnectionRequestStatus.Pending &&
                r.TargetUserId == me, cancellationToken);

        var newConn30 = await _context.ConnectionRequests
            .AsNoTracking()
            .CountAsync(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                (r.RespondedUtc ?? r.CreatedUtc) >= d30 &&
                (r.RequesterId == me || r.TargetUserId == me), cancellationToken);

        var followers = await _context.UserFollows
            .AsNoTracking()
            .CountAsync(f => f.FolloweeId == me, cancellationToken);

        var following = await _context.UserFollows
            .AsNoTracking()
            .CountAsync(f => f.FollowerId == me, cancellationToken);

        return new ProfileInsightsDto(views7, views30, unique7, connCount, newConn30, pendingIn, followers, following);
    }
}
