namespace Panacee.Sigma.Application.Follows.Models;

/// <summary>Maps to int for JSON: 0 None, 1 Following, 2 PendingOutgoing, 3 PendingIncoming.</summary>
public enum FollowUiState
{
    None = 0,
    Following = 1,
    PendingOutgoing = 2,
    PendingIncoming = 3
}
