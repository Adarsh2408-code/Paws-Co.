using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Queries;

public record PendingConnectionsBundle(
    List<ConnectionRequestRowDto> Incoming,
    List<ConnectionRequestRowDto> Outgoing);

public record GetPendingConnectionRequestsQuery : IRequest<PendingConnectionsBundle>;

public class GetPendingConnectionRequestsQueryHandler : IRequestHandler<GetPendingConnectionRequestsQuery, PendingConnectionsBundle>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetPendingConnectionRequestsQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<PendingConnectionsBundle> Handle(GetPendingConnectionRequestsQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var rows = await _context.ConnectionRequests
            .AsNoTracking()
            .Where(r => r.Status == ConnectionRequestStatus.Pending &&
                        (r.RequesterId == me || r.TargetUserId == me))
            .ToListAsync(cancellationToken);

        var peerIds = rows
            .Select(r => r.RequesterId == me ? r.TargetUserId : r.RequesterId)
            .Distinct()
            .ToList();

        var profiles = await _context.UserDetails
            .AsNoTracking()
            .Where(u => peerIds.Contains(u.UserId))
            .ToDictionaryAsync(u => u.UserId, cancellationToken);

        static ConnectionRequestRowDto Map(ConnectionRequest r, string me, Dictionary<string, UserDetail> dict)
        {
            var peerId = r.RequesterId == me ? r.TargetUserId : r.RequesterId;
            dict.TryGetValue(peerId, out var p);
            return new ConnectionRequestRowDto
            {
                Id = r.Id,
                RequesterId = r.RequesterId,
                TargetUserId = r.TargetUserId,
                Status = r.Status,
                CreatedUtc = r.CreatedUtc,
                RespondedUtc = r.RespondedUtc,
                PeerUserId = peerId,
                PeerUserName = p?.UserName ?? "",
                PeerFullName = p?.FullName ?? "",
                PeerProfileImage = p?.ProfileImage
            };
        }

        var incoming = rows.Where(r => r.TargetUserId == me).Select(r => Map(r, me, profiles)).OrderByDescending(x => x.CreatedUtc).ToList();
        var outgoing = rows.Where(r => r.RequesterId == me).Select(r => Map(r, me, profiles)).OrderByDescending(x => x.CreatedUtc).ToList();

        return new PendingConnectionsBundle(incoming, outgoing);
    }
}
