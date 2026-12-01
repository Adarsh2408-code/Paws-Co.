using Microsoft.Extensions.Caching.Memory;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Connections;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public enum SuggestedAccountsKind
{
    PeopleYouMayKnow = 0,
    Creators = 1,
    Businesses = 2
}

public record GetSuggestedAccountsQuery(SuggestedAccountsKind Kind, int Take = 30) : IRequest<List<ProfileListItemDto>>;

public class GetSuggestedAccountsQueryHandler : IRequestHandler<GetSuggestedAccountsQuery, List<ProfileListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;
    private readonly IMemoryCache _cache;

    public GetSuggestedAccountsQueryHandler(IApplicationDbContext context, IUser user, IMemoryCache cache)
    {
        _context = context;
        _user = user;
        _cache = cache;
    }

    public async Task<List<ProfileListItemDto>> Handle(GetSuggestedAccountsQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var take = Math.Clamp(request.Take, 1, 60);
        var cacheKey = $"sigma:suggest:v1:{me}:{(int)request.Kind}:{take}";

        if (_cache.TryGetValue(cacheKey, out List<ProfileListItemDto>? hit) && hit != null)
            return hit;

        List<ProfileListItemDto> result = request.Kind switch
        {
            SuggestedAccountsKind.PeopleYouMayKnow => await PeopleYouMayKnowAsync(me, take, cancellationToken),
            SuggestedAccountsKind.Creators => await ByAccountTypeAsync(me, AccountType.Creator, take, cancellationToken),
            SuggestedAccountsKind.Businesses => await ByAccountTypeAsync(me, AccountType.Business, take, cancellationToken),
            _ => []
        };

        _cache.Set(cacheKey, result, new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(3)
        });

        return result;
    }

    private async Task<List<ProfileListItemDto>> PeopleYouMayKnowAsync(string me, int take, CancellationToken cancellationToken)
    {
        var myFollowees = await _context.UserFollows
            .AsNoTracking()
            .Where(f => f.FollowerId == me)
            .Select(f => f.FolloweeId)
            .ToListAsync(cancellationToken);

        var mySet = myFollowees.ToHashSet();
        mySet.Add(me);

        if (myFollowees.Count == 0)
        {
            return await _context.UserDetails
                .AsNoTracking()
                .Where(u => u.UserId != me && u.IsActive && !u.IsBan)
                .Where(u =>
                    !_context.UserFollows.Any(f => f.FollowerId == me && f.FolloweeId == u.UserId))
                .Where(u =>
                    !_context.UserBlocks.Any(b =>
                        (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                        (b.BlockerId == u.UserId && b.BlockedUserId == me)))
                .OrderBy(u => u.UserName)
                .Take(take)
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

        var candidateScores = await _context.UserFollows
            .AsNoTracking()
            .Where(f => myFollowees.Contains(f.FollowerId) && !mySet.Contains(f.FolloweeId))
            .GroupBy(f => f.FolloweeId)
            .Select(g => new { UserId = g.Key, Score = g.Count() })
            .OrderByDescending(x => x.Score)
            .Take(take * 3)
            .ToListAsync(cancellationToken);

        var candidateIds = candidateScores.Select(x => x.UserId).ToList();

        var rows = await _context.UserDetails
            .AsNoTracking()
            .Where(u => candidateIds.Contains(u.UserId) && u.IsActive && !u.IsBan)
            .Where(u => !_context.UserFollows.Any(f => f.FollowerId == me && f.FolloweeId == u.UserId))
            .Where(u =>
                !_context.UserBlocks.Any(b =>
                    (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                    (b.BlockerId == u.UserId && b.BlockedUserId == me)))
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

        var rank = candidateScores
            .Select((x, idx) => (x.UserId, x.Score, idx))
            .ToDictionary(t => t.UserId, t => (t.Score, t.idx));

        return rows
            .OrderByDescending(r => rank.TryGetValue(r.UserId, out var rk) ? rk.Score : 0)
            .ThenBy(r => r.UserName)
            .Take(take)
            .ToList();
    }

    private async Task<List<ProfileListItemDto>> ByAccountTypeAsync(
        string me,
        AccountType accountType,
        int take,
        CancellationToken cancellationToken)
    {
        var typedIds = await _context.UserDetails
            .AsNoTracking()
            .Where(u => u.AccountType == accountType && u.IsActive && !u.IsBan)
            .Select(u => u.UserId)
            .ToListAsync(cancellationToken);

        var ranked = await _context.UserFollows
            .AsNoTracking()
            .Where(f => typedIds.Contains(f.FolloweeId))
            .GroupBy(f => f.FolloweeId)
            .Select(g => new { UserId = g.Key, C = g.Count() })
            .OrderByDescending(x => x.C)
            .Take(take * 2)
            .ToListAsync(cancellationToken);

        var order = ranked.Select((x, i) => (x.UserId, i)).ToDictionary(x => x.UserId, x => x.i);
        var pick = ranked.Select(x => x.UserId).ToHashSet();

        // Do not use Dictionary.GetValueOrDefault (or OrderBy over in-memory rank) inside IQueryable —
        // EF Core cannot translate it. Fetch candidates, then order in memory (see PeopleYouMayKnowAsync).
        var rows = await _context.UserDetails
            .AsNoTracking()
            .Where(u => pick.Contains(u.UserId) && u.UserId != me)
            .Where(u =>
                !_context.UserBlocks.Any(b =>
                    (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                    (b.BlockerId == u.UserId && b.BlockedUserId == me)))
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

        return rows
            .OrderBy(u => order.TryGetValue(u.UserId, out var idx) ? idx : int.MaxValue)
            .Take(take)
            .ToList();
    }
}
