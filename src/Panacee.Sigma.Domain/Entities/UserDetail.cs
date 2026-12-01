namespace Panacee.Sigma.Domain.Entities;

public class UserDetail : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public required string UserName { get; set; } 

    public required string FullName { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    public Gender Gender { get; set; }

    public DateTimeOffset JoinedDate { get; set; }

    public string? Country { get; set; }

    public string? location { get; set; }

    public string? IpAddress { get; set; }

    public string? Bio { get; set; }

    public string? ProfileImage { get; set; }

    public string? Title { get; set; }

    public PlanType PlanType { get; set; }

    public AccountType AccountType { get; set; } = AccountType.User;

    public bool IsActive { get; set; }

    public bool IsBan { get; set; }

    /// <summary>Platform-verified person badge (moderation).</summary>
    public bool IsVerified { get; set; }

    public string? WebsiteUrl { get; set; }

    public string? LinkedInUrl { get; set; }

    public string? TwitterUrl { get; set; }

    public string? InstagramUrl { get; set; }
}
