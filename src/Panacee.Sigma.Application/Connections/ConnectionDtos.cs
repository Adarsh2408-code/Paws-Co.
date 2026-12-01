using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Connections;

public enum ConnectionUiState
{
    None = 0,
    PendingOutgoing = 1,
    PendingIncoming = 2,
    Connected = 3
}

public record ConnectionStatusDto(ConnectionUiState State, int? PendingRequestId);

public record ConnectionRequestRowDto
{
    public required int Id { get; init; }
    public required string RequesterId { get; init; }
    public required string TargetUserId { get; init; }
    public required ConnectionRequestStatus Status { get; init; }
    public DateTime CreatedUtc { get; init; }
    public DateTime? RespondedUtc { get; init; }
    public required string PeerUserId { get; init; }
    public required string PeerUserName { get; init; }
    public required string PeerFullName { get; init; }
    public string? PeerProfileImage { get; init; }
}

public record ProfileListItemDto
{
    public required string UserId { get; init; }
    public required string UserName { get; init; }
    public required string FullName { get; init; }
    public string? ProfileImage { get; init; }
    public AccountType AccountType { get; init; }
    public bool IsVerified { get; init; }
}
