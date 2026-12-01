namespace Panacee.Sigma.Application.CompanyMembers;

public record CompanyMemberDto
{
    public int Id { get; init; }
    public int CompanyDetailId { get; init; }
    public string UserId { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string? Title { get; init; }
    public DateTimeOffset JoinedAt { get; init; }
    public bool IsActive { get; init; }
}

public record UserEmploymentDto
{
    public int CompanyDetailId { get; init; }
    public string CompanyName { get; init; } = string.Empty;
    public string? CompanyLogoUrl { get; init; }
    public string Role { get; init; } = string.Empty;
    public string? Title { get; init; }
    public bool IsActive { get; init; }
}

/// <summary>Active company roster for public profile (no admin-only fields).</summary>
public record CompanyTeamMemberPublicDto
{
    public required string UserId { get; init; }
    public required string UserName { get; init; }
    public required string FullName { get; init; }
    public string? ProfileImage { get; init; }
    public required string Role { get; init; }
    public string? Title { get; init; }
}
