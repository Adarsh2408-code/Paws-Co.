using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Services;

public static class SubOrderStateMachine
{
    private static readonly Dictionary<SubOrderStatus, HashSet<SubOrderStatus>> AllowedTransitions = new()
    {
        [SubOrderStatus.PendingConfirmation] = new() { SubOrderStatus.Confirmed, SubOrderStatus.Cancelled },
        [SubOrderStatus.Confirmed] = new() { SubOrderStatus.Packed, SubOrderStatus.Cancelled },
        [SubOrderStatus.Packed] = new() { SubOrderStatus.Shipped, SubOrderStatus.Cancelled },
        [SubOrderStatus.Shipped] = new() { SubOrderStatus.Delivered },
        [SubOrderStatus.Delivered] = new() { SubOrderStatus.ReturnRequested },
        [SubOrderStatus.ReturnRequested] = new() { SubOrderStatus.Returned, SubOrderStatus.Delivered },
        [SubOrderStatus.Returned] = new() { SubOrderStatus.Refunded },
        [SubOrderStatus.Cancelled] = new(),
        [SubOrderStatus.Refunded] = new()
    };

    public static bool CanTransition(SubOrderStatus from, SubOrderStatus to) =>
        AllowedTransitions.TryGetValue(from, out var allowed) && allowed.Contains(to);

    public static void EnsureValidTransition(SubOrderStatus from, SubOrderStatus to)
    {
        if (!CanTransition(from, to))
            throw new InvalidOperationException($"Invalid SubOrder transition from '{from}' to '{to}'.");
    }
}
