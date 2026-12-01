using System;

namespace Panacee.Sigma.Domain.Entities;

public class UserFollow
{
    public string FollowerId { get; set; } = null!;
    // Optional navigation property depending on architecture if needed.
    // For now we just use the strings to hook up logic manually, or map to IdentityUser.

    public string FolloweeId { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
