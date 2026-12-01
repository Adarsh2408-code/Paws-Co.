using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Queries;

public record GetAcceptedConnectionsQuery(string UserId, int Skip = 0, int Take = 50) : IRequest<List<ProfileListItemDto>>;

public class GetAcceptedConnectionsQueryHandler : IRequestHandler<GetAcceptedConnectionsQuery, List<ProfileListItemDto>>
{
    private readonly IApplicationDbContext _context;

    public GetAcceptedConnectionsQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<ProfileListItemDto>> Handle(GetAcceptedConnectionsQuery request, CancellationToken cancellationToken)
    {
        var uid = request.UserId.Trim();
        var take = Math.Clamp(request.Take, 1, 100);
        var skip = Math.Max(0, request.Skip);

        var peerIds = await _context.ConnectionRequests
            .AsNoTracking()
            .Where(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                (r.RequesterId == uid || r.TargetUserId == uid))
            .Select(r => r.RequesterId == uid ? r.TargetUserId : r.RequesterId)
            .ToListAsync(cancellationToken);

        var ordered = peerIds.Distinct().OrderBy(x => x).Skip(skip).Take(take).ToList();

        return await _context.UserDetails
            .AsNoTracking()
            .Where(u => ordered.Contains(u.UserId))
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
