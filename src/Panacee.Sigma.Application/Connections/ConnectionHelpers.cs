using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections;

internal static class ConnectionHelpers
{
    public static Task<ConnectionRequest?> FindAcceptedAsync(
        IApplicationDbContext context,
        string userA,
        string userB,
        CancellationToken cancellationToken) =>
        context.ConnectionRequests
            .FirstOrDefaultAsync(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                ((r.RequesterId == userA && r.TargetUserId == userB) ||
                 (r.RequesterId == userB && r.TargetUserId == userA)), cancellationToken);
}
