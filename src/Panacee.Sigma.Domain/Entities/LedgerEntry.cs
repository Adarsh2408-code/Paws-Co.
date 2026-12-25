using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class LedgerEntry : BaseAuditableEntity
{
    public Guid TransactionGroupId { get; set; }
    public LedgerEntryType EntryType { get; set; }
    public LedgerAccountType AccountType { get; set; }
    public LedgerDirection Direction { get; set; }
    public long AmountPaise { get; set; }
    public int? OrderId { get; set; }
    public int? SubOrderId { get; set; }
    public int? SettlementId { get; set; }
    public Settlement? Settlement { get; set; }
    public string Description { get; set; } = string.Empty;
}

public class Settlement : BaseAuditableEntity
{
    public int SellerProfileId { get; set; }
    public SellerProfile SellerProfile { get; set; } = null!;
    public DateTimeOffset PeriodStart { get; set; }
    public DateTimeOffset PeriodEnd { get; set; }
    public long GrossSalesPaise { get; set; }
    public long CommissionPaise { get; set; }
    public long FeesPaise { get; set; }
    public long RefundsPaise { get; set; }
    public long NetPayoutPaise { get; set; }
    public SettlementStatus Status { get; set; } = SettlementStatus.Draft;
    public string? PayoutReference { get; set; }
    public DateTimeOffset? PaidAt { get; set; }

    public ICollection<LedgerEntry> LedgerEntries { get; set; } = new List<LedgerEntry>();
}

public class OutboxEvent : BaseAuditableEntity
{
    public string EventType { get; set; } = string.Empty;
    public string PayloadJson { get; set; } = "{}";
    public OutboxEventStatus Status { get; set; } = OutboxEventStatus.Pending;
    public int Attempts { get; set; }
    public DateTimeOffset NextAttemptAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ProcessedAt { get; set; }
}
