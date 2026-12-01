using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;

public record UserDetailDto
{
    [System.Text.Json.Serialization.JsonPropertyName("profileId")]
    public int Id { get; init; }

    [System.Text.Json.Serialization.JsonPropertyName("id")]
    public required string UserId { get; init; }

    public required string UserName { get; set; }
    public string? Email { get; set; }

    public required string FullName { get; set; }

    public DateOnly? DateOfBirth { get; init; }

    public DateTimeOffset JoinedDate { get; init; }

    public Gender Gender { get; init; }

    public string? Country { get; init; }

    public string? location { get; set; }

    public string? IpAddress { get; init; }

    public string? Bio { get; init; }

    [System.Text.Json.Serialization.JsonPropertyName("profileImage")]
    public string? ProfileImage { get; init; }

    public string? Title { get; init; }

    public PlanType PlanType { get; init; }

    public AccountType AccountType { get; init; } = AccountType.User;

    public bool IsActive { get; init; } = true;

    public bool IsBan { get; init; }

    public bool IsVerified { get; init; }

    public string? WebsiteUrl { get; init; }

    public string? LinkedInUrl { get; init; }

    public string? TwitterUrl { get; init; }

    public string? InstagramUrl { get; init; }
}
