using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Queries;

public record GetConnectionStatusQuery(string TargetUserId) : IRequest<ConnectionStatusDto>;

public class GetConnectionStatusQueryHandler : IRequestHandler<GetConnectionStatusQuery, ConnectionStatusDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetConnectionStatusQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<ConnectionStatusDto> Handle(GetConnectionStatusQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            return new ConnectionStatusDto(ConnectionUiState.None, null);

        var target = request.TargetUserId.Trim();
        if (me == target)
            return new ConnectionStatusDto(ConnectionUiState.None, null);

        var accepted = await _context.ConnectionRequests
            .AsNoTracking()
            .AnyAsync(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                ((r.RequesterId == me && r.TargetUserId == target) ||
                 (r.RequesterId == target && r.TargetUserId == me)), cancellationToken);

        if (accepted)
            return new ConnectionStatusDto(ConnectionUiState.Connected, null);

        var outPending = await _context.ConnectionRequests
            .AsNoTracking()
            .FirstOrDefaultAsync(r =>
                r.Status == ConnectionRequestStatus.Pending &&
                r.RequesterId == me &&
                r.TargetUserId == target, cancellationToken);

        if (outPending != null)
            return new ConnectionStatusDto(ConnectionUiState.PendingOutgoing, outPending.Id);

        var inPending = await _context.ConnectionRequests
            .AsNoTracking()
            .FirstOrDefaultAsync(r =>
                r.Status == ConnectionRequestStatus.Pending &&
                r.RequesterId == target &&
                r.TargetUserId == me, cancellationToken);

        if (inPending != null)
            return new ConnectionStatusDto(ConnectionUiState.PendingIncoming, inPending.Id);

        return new ConnectionStatusDto(ConnectionUiState.None, null);
    }
}
