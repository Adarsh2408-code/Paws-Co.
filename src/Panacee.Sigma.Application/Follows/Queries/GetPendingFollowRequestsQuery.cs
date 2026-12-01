using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Follows.Models;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record PendingFollowsBundle(
    List<FollowRequestRowDto> Incoming,
    List<FollowRequestRowDto> Outgoing);

public record GetPendingFollowRequestsQuery : IRequest<PendingFollowsBundle>;

public class GetPendingFollowRequestsQueryHandler
    : IRequestHandler<GetPendingFollowRequestsQuery, PendingFollowsBundle>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetPendingFollowRequestsQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<PendingFollowsBundle> Handle(
        GetPendingFollowRequestsQuery request,
        CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
        {
            throw new UnauthorizedAccessException();
        }

        var rows = await _context.FollowRequests
            .AsNoTracking()
            .Where(r => r.RequesterId == me || r.TargetUserId == me)
            .ToListAsync(cancellationToken);

        var peerIds = rows
            .Select(r => r.RequesterId == me ? r.TargetUserId : r.RequesterId)
            .Distinct()
            .ToList();

        var profiles = await _context.UserDetails
            .AsNoTracking()
            .Where(u => peerIds.Contains(u.UserId))
            .ToDictionaryAsync(u => u.UserId, cancellationToken);

        static FollowRequestRowDto Map(FollowRequest r, string me, Dictionary<string, UserDetail> dict)
        {
            var peerId = r.RequesterId == me ? r.TargetUserId : r.RequesterId;
            dict.TryGetValue(peerId, out var p);
            return new FollowRequestRowDto
            {
                Id = r.Id,
                RequesterId = r.RequesterId,
                TargetUserId = r.TargetUserId,
                CreatedUtc = r.CreatedUtc,
                PeerUserId = peerId,
                PeerUserName = p?.UserName ?? "",
                PeerFullName = p?.FullName ?? "",
                PeerProfileImage = p?.ProfileImage
            };
        }

        var incoming = rows
            .Where(r => r.TargetUserId == me)
            .Select(r => Map(r, me, profiles))
            .OrderByDescending(x => x.CreatedUtc)
            .ToList();
        var outgoing = rows
            .Where(r => r.RequesterId == me)
            .Select(r => Map(r, me, profiles))
            .OrderByDescending(x => x.CreatedUtc)
            .ToList();

        return new PendingFollowsBundle(incoming, outgoing);
    }
}
