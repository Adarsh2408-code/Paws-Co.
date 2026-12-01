namespace Panacee.Sigma.Application.Follows.Models;

public class FollowRequestRowDto
{
    public int Id { get; set; }
    public required string RequesterId { get; set; }
    public required string TargetUserId { get; set; }
    public DateTime CreatedUtc { get; set; }
    public required string PeerUserId { get; set; }
    public string PeerUserName { get; set; } = "";
    public string PeerFullName { get; set; } = "";
    public string? PeerProfileImage { get; set; }
}
