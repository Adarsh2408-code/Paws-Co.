using Microsoft.Extensions.Caching.Memory;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Connections;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record GetTrendingAccountsQuery(int Take = 24) : IRequest<List<ProfileListItemDto>>;

public class GetTrendingAccountsQueryHandler : IRequestHandler<GetTrendingAccountsQuery, List<ProfileListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _viewer;
    private readonly IMemoryCache _cache;

    public GetTrendingAccountsQueryHandler(IApplicationDbContext context, IUser viewer, IMemoryCache cache)
    {
        _context = context;
        _viewer = viewer;
        _cache = cache;
    }

    public async Task<List<ProfileListItemDto>> Handle(GetTrendingAccountsQuery request, CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 60);
        var me = _viewer.Id ?? "";
        var cacheKey = $"sigma:trending:v1:{take}:{me}";

        if (_cache.TryGetValue(cacheKey, out List<ProfileListItemDto>? cached) && cached != null)
            return cached;

        var ranked = await _context.UserFollows
            .AsNoTracking()
            .GroupBy(f => f.FolloweeId)
            .Select(g => new { UserId = g.Key, Score = g.Count() })
            .OrderByDescending(x => x.Score)
            .Take(take * 2)
            .ToListAsync(cancellationToken);

        var ids = ranked.Select(x => x.UserId).ToList();

        var q = _context.UserDetails.AsNoTracking()
            .Where(u => ids.Contains(u.UserId) && u.IsActive && !u.IsBan);

        if (!string.IsNullOrEmpty(me))
        {
            q = q.Where(u =>
                u.UserId != me &&
                !_context.UserBlocks.Any(b =>
                    (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                    (b.BlockerId == u.UserId && b.BlockedUserId == me)));
        }

        var profiles = await q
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

        var order = ranked.Select((x, i) => (x.UserId, i)).ToDictionary(x => x.UserId, x => x.i);
        var result = profiles
            .OrderBy(p => order.GetValueOrDefault(p.UserId, int.MaxValue))
            .Take(take)
            .ToList();

        _cache.Set(cacheKey, result, new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(3)
        });

        return result;
    }
}
