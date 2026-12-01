using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Common.Social;

public static class SocialGraph
{
    public static Task<bool> IsEitherBlockedAsync(
        IApplicationDbContext context,
        string userIdA,
        string userIdB,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(userIdA) || string.IsNullOrEmpty(userIdB) || userIdA == userIdB)
            return Task.FromResult(false);

        return context.UserBlocks.AnyAsync(b =>
            (b.BlockerId == userIdA && b.BlockedUserId == userIdB) ||
            (b.BlockerId == userIdB && b.BlockedUserId == userIdA), cancellationToken);
    }

    /// <summary>User ids that have an accepted connection with <paramref name="userId"/>.</summary>
    public static async Task<HashSet<string>> GetConnectedUserIdSetAsync(
        IApplicationDbContext context,
        string userId,
        CancellationToken cancellationToken)
    {
        var list = await context.ConnectionRequests
            .AsNoTracking()
            .Where(r => r.Status == ConnectionRequestStatus.Accepted &&
                        (r.RequesterId == userId || r.TargetUserId == userId))
            .Select(r => r.RequesterId == userId ? r.TargetUserId : r.RequesterId)
            .ToListAsync(cancellationToken);

        return list.ToHashSet();
    }
}
