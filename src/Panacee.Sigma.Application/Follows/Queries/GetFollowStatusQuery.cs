using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Follows.Models;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record GetFollowStatusQuery(string TargetUserId) : IRequest<FollowStatusDto>;

public class GetFollowStatusQueryHandler : IRequestHandler<GetFollowStatusQuery, FollowStatusDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetFollowStatusQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<FollowStatusDto> Handle(GetFollowStatusQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
        {
            return new FollowStatusDto(FollowUiState.None, null);
        }

        var target = request.TargetUserId.Trim();
        if (me == target)
        {
            return new FollowStatusDto(FollowUiState.None, null);
        }

        var isFollowing = await _context.UserFollows
            .AsNoTracking()
            .AnyAsync(f => f.FollowerId == me && f.FolloweeId == target, cancellationToken);
        if (isFollowing)
        {
            return new FollowStatusDto(FollowUiState.Following, null);
        }

        var outPending = await _context.FollowRequests
            .AsNoTracking()
            .FirstOrDefaultAsync(
                r => r.RequesterId == me && r.TargetUserId == target,
                cancellationToken);
        if (outPending != null)
        {
            return new FollowStatusDto(FollowUiState.PendingOutgoing, outPending.Id);
        }

        var inPending = await _context.FollowRequests
            .AsNoTracking()
            .FirstOrDefaultAsync(
                r => r.RequesterId == target && r.TargetUserId == me,
                cancellationToken);
        if (inPending != null)
        {
            return new FollowStatusDto(FollowUiState.PendingIncoming, inPending.Id);
        }

        return new FollowStatusDto(FollowUiState.None, null);
    }
}
