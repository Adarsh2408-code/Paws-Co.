namespace Panacee.Sigma.Application.Follows.Models;

public record FollowUserResult(FollowUserOutcome Outcome, int? FollowRequestId)
{
    public static FollowUserResult Following() => new(FollowUserOutcome.AlreadyFollowing, null);
    public static FollowUserResult Pending(int requestId) => new(FollowUserOutcome.Pending, requestId);
    public static FollowUserResult Queued(int requestId) => new(FollowUserOutcome.Queued, requestId);
}

public enum FollowUserOutcome
{
    AlreadyFollowing = 0,
    Pending = 1,
    Queued = 2
}
