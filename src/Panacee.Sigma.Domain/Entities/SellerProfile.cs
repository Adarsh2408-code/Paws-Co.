using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class SellerProfile : BaseAuditableEntity
{
    public string UserId { get; set; } = string.Empty;
    public string StoreName { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Gstin { get; set; }
    public string Pan { get; set; } = string.Empty;
    public string PickupAddressJson { get; set; } = "{}";
    public KycStatus KycStatus { get; set; } = KycStatus.Pending;
    public int CommissionRateBps { get; set; } = 1000;
    public DateTimeOffset? ApprovedAt { get; set; }

    public ICollection<Product> Products { get; set; } = new List<Product>();
    public ICollection<SubOrder> SubOrders { get; set; } = new List<SubOrder>();
    public ICollection<Settlement> Settlements { get; set; } = new List<Settlement>();
}
