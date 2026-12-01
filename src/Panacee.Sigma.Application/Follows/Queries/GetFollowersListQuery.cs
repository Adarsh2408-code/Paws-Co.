using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Connections;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record GetFollowersListQuery(string UserId, int Skip = 0, int Take = 50) : IRequest<List<ProfileListItemDto>>;

public class GetFollowersListQueryHandler : IRequestHandler<GetFollowersListQuery, List<ProfileListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _viewer;

    public GetFollowersListQueryHandler(IApplicationDbContext context, IUser viewer)
    {
        _context = context;
        _viewer = viewer;
    }

    public async Task<List<ProfileListItemDto>> Handle(GetFollowersListQuery request, CancellationToken cancellationToken)
    {
        var profileId = request.UserId.Trim();
        var take = Math.Clamp(request.Take, 1, 100);
        var skip = Math.Max(0, request.Skip);
        var me = _viewer.Id;

        var followerIds = await _context.UserFollows
            .AsNoTracking()
            .Where(f => f.FolloweeId == profileId)
            .OrderBy(f => f.FollowerId)
            .Skip(skip)
            .Take(take)
            .Select(f => f.FollowerId)
            .ToListAsync(cancellationToken);

        var q = _context.UserDetails.AsNoTracking().Where(u => followerIds.Contains(u.UserId));

        if (!string.IsNullOrEmpty(me))
        {
            q = q.Where(u =>
                !_context.UserBlocks.Any(b =>
                    (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                    (b.BlockerId == u.UserId && b.BlockedUserId == me)));
        }

        return await q
            .OrderBy(u => u.UserName)
            .Select(u => new ProfileListItemDto
            {
                UserId = u.UserId,
                UserName = u.UserName,
                FullName = u.FullName,
                ProfileImage = u.ProfileImage,
                AccountType = u.AccountType,
                IsVerified = u.IsVerified
            })
            .ToListAsync(cancellationToken);
    }
}
