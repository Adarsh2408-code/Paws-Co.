using System.Collections.Concurrent;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Infrastructure.Services.Chat;

public sealed class InMemoryGroupMembershipEventPublisher : IGroupMembershipEventPublisher
{
    private sealed class UserEventQueue
    {
        public ConcurrentQueue<GroupMembershipUpdatedEvent> Events { get; } = new();
        public SemaphoreSlim Signal { get; } = new(0);
    }

    private readonly ConcurrentDictionary<string, UserEventQueue> _queues = new();

    public void Publish(GroupMembershipUpdatedEvent membershipEvent)
    {
        if (string.IsNullOrWhiteSpace(membershipEvent.UserId))
        {
            return;
        }

        var queue = _queues.GetOrAdd(membershipEvent.UserId, _ => new UserEventQueue());
        queue.Events.Enqueue(membershipEvent);
        queue.Signal.Release();
    }

    public async Task<IReadOnlyList<GroupMembershipUpdatedEvent>> DequeueAsync(
        string userId,
        TimeSpan timeout,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(userId))
        {
            return Array.Empty<GroupMembershipUpdatedEvent>();
        }

        var queue = _queues.GetOrAdd(userId, _ => new UserEventQueue());
        var events = Drain(queue);
        if (events.Count > 0)
        {
            return events;
        }

        try
        {
            await queue.Signal.WaitAsync(timeout, cancellationToken);
        }
        catch (OperationCanceledException)
        {
            return Array.Empty<GroupMembershipUpdatedEvent>();
        }

        return Drain(queue);
    }

    private static IReadOnlyList<GroupMembershipUpdatedEvent> Drain(UserEventQueue queue)
    {
        var events = new List<GroupMembershipUpdatedEvent>();
        while (queue.Events.TryDequeue(out var membershipEvent))
        {
            events.Add(membershipEvent);
        }

        return events;
    }
}
