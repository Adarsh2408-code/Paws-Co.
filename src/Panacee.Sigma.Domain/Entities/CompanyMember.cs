namespace Panacee.Sigma.Domain.Entities;

public class CompanyMember : BaseAuditableEntity
{
    public int CompanyDetailId { get; set; }
    public CompanyDetail CompanyDetail { get; set; } = null!;

    public string UserId { get; set; } = null!;

    public string Role { get; set; } = "Member";
    public string? Title { get; set; }
    public DateTimeOffset JoinedAt { get; set; } = DateTimeOffset.UtcNow;
    public bool IsActive { get; set; } = true;
}
