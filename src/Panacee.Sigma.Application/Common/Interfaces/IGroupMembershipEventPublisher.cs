using System.Text.Json.Serialization;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IGroupMembershipEventPublisher
{
    void Publish(GroupMembershipUpdatedEvent membershipEvent);

    Task<IReadOnlyList<GroupMembershipUpdatedEvent>> DequeueAsync(
        string userId,
        TimeSpan timeout,
        CancellationToken cancellationToken);
}

public sealed record GroupMembershipUpdatedEvent(
    [property: JsonPropertyName("user_id")] string UserId,
    [property: JsonPropertyName("groups")] IReadOnlyList<string> Groups,
    [property: JsonPropertyName("action")] string Action)
{
    [JsonPropertyName("event")]
    public string Event { get; init; } = "group_membership_updated";
}
