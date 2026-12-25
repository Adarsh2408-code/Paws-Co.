using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class ReturnRequest : BaseAuditableEntity
{
    public int SubOrderId { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
    public string BuyerUserId { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ReturnRequestStatus Status { get; set; } = ReturnRequestStatus.Requested;
    public long RefundAmountPaise { get; set; }
    public string? AdminNotes { get; set; }
    public DateTimeOffset? ResolvedAt { get; set; }
}

public class SubOrderStatusHistory : BaseAuditableEntity
{
    public int SubOrderId { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
    public SubOrderStatus FromStatus { get; set; }
    public SubOrderStatus ToStatus { get; set; }
    public string? ChangedByUserId { get; set; }
    public string? Note { get; set; }
}
