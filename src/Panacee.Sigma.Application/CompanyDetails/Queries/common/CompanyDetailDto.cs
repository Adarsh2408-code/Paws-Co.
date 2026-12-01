using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.CompanyDetails.Queries.GetCurrentCompanyDetail;

public record CompanyDetailDto
{
    public int Id { get; init; }
    public required string UserId { get; init; }
    public required string UserName { get; init; }
    public required string CompanyName { get; init; }
    public string? LegalName { get; init; }
    public string? RegistrationNumber { get; init; }
    public DateOnly? FoundedDate { get; init; }
    public BusinessType BusinessType { get; init; }
    public string? Industry { get; init; }
    public string? Country { get; init; }
    public string? Location { get; init; }
    public string? BusinessAddress { get; init; }
    public string? ContactEmail { get; init; }
    public string? ContactPhone { get; init; }
    public string? WebsiteUrl { get; init; }
    public string? Bio { get; init; }
    public string? LogoUrl { get; init; }
    public DateTimeOffset JoinedDate { get; init; }
    public string? IpAddress { get; init; }
    public PlanType PlanType { get; init; }
    public bool IsVerified { get; init; }
    public bool IsActive { get; init; }
    public bool IsBan { get; init; }
}
