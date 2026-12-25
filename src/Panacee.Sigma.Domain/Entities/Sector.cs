namespace Panacee.Sigma.Domain.Entities;

public class Sector : BaseAuditableEntity
{
    public required string Code { get; set; } // e.g. "pet-care"

    public required string DisplayName { get; set; }

    public string? DisplayNameHi { get; set; }

    public string? Description { get; set; }

    public int DefaultReturnWindowDays { get; set; } = 7;

    public bool CodEnabled { get; set; } = true;

    public long CodMaxOrderValuePaise { get; set; } = 500000; // ₹5,000

    public string? ProhibitedTermsJson { get; set; } // JSON array of prohibited keywords

    public int SellerSlaAcceptHours { get; set; } = 24;

    public int SellerSlaDispatchHours { get; set; } = 48;

    public bool IsActive { get; set; } = true;

    public string? Currency { get; set; } = "INR";

    public ICollection<Category> Categories { get; set; } = new List<Category>();
}
