using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Queries;

public record SearchMyConnectionsQuery(
    string? Query,
    AccountType? AccountTypeFilter = null,
    bool? VerifiedOnly = null,
    int Take = 40) : IRequest<List<ProfileListItemDto>>;

public class SearchMyConnectionsQueryHandler : IRequestHandler<SearchMyConnectionsQuery, List<ProfileListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public SearchMyConnectionsQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<List<ProfileListItemDto>> Handle(SearchMyConnectionsQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var peerIds = await _context.ConnectionRequests
            .AsNoTracking()
            .Where(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                (r.RequesterId == me || r.TargetUserId == me))
            .Select(r => r.RequesterId == me ? r.TargetUserId : r.RequesterId)
            .Distinct()
            .ToListAsync(cancellationToken);

        var q = _context.UserDetails.AsNoTracking().Where(u => peerIds.Contains(u.UserId));

        if (request.AccountTypeFilter is { } at)
            q = q.Where(u => u.AccountType == at);

        if (request.VerifiedOnly == true)
            q = q.Where(u => u.IsVerified);

        var qt = request.Query?.Trim();
        if (!string.IsNullOrEmpty(qt))
        {
            var ql = qt.ToLowerInvariant();
            q = q.Where(u =>
                u.UserName.ToLower().Contains(ql) ||
                u.FullName.ToLower().Contains(ql));
        }

        var take = Math.Clamp(request.Take, 1, 100);

        return await q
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
}
