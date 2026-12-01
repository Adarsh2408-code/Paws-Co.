namespace Panacee.Sigma.Domain.Entities;

public class CompanyDetail : BaseAuditableEntity
{
    // Identity Link
    public required string UserId { get; set; }

    // Display & Legal Names
    public required string UserName { get; set; }
    public required string CompanyName { get; set; }
    public string? LegalName { get; set; }
    public string? RegistrationNumber { get; set; }

    // Business Demographics
    public DateOnly? FoundedDate { get; set; }
    public BusinessType BusinessType { get; set; }
    public string? Industry { get; set; }

    // Public Contact & Location
    public string? Country { get; set; }
    public string? Location { get; set; }
    public string? BusinessAddress { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string? WebsiteUrl { get; set; }

    // Profile Presentation
    public string? Bio { get; set; }
    public string? LogoUrl { get; set; }

    // Audit & System
    public DateTimeOffset JoinedDate { get; set; }
    public string? IpAddress { get; set; }
    public PlanType PlanType { get; set; }

    // Status Flags
    public bool IsVerified { get; set; }
    public bool IsActive { get; set; }
    public bool IsBan { get; set; }

    public ICollection<CompanyMember> Members { get; set; } = new List<CompanyMember>();
}
