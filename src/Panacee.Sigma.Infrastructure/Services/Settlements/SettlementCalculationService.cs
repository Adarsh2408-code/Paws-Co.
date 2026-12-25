using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Infrastructure.Services.Settlements;

public class SettlementCalculationService
{
    private readonly IApplicationDbContext _context;

    public SettlementCalculationService(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<Settlement>> GenerateWeeklyDraftsAsync(
        DateTimeOffset periodStart,
        DateTimeOffset periodEnd,
        int returnWindowDays = 7,
        CancellationToken ct = default)
    {
        var cutoff = DateTimeOffset.UtcNow.AddDays(-returnWindowDays);

        var eligible = await _context.SubOrders
            .Where(s => s.Status == SubOrderStatus.Delivered && !s.IsSettled)
            .ToListAsync(ct);

        eligible = eligible
            .Where(s => s.DeliveredAt.HasValue && s.DeliveredAt.Value <= cutoff)
            .ToList();

        var created = new List<Settlement>();
        foreach (var group in eligible.GroupBy(s => s.SellerProfileId))
        {
            var gross = group.Sum(s => s.SubtotalPaise);
            var commission = group.Sum(s => s.CommissionPaise);
            var fees = group.Sum(s => s.FeesPaise);
            var refunds = group.Sum(s => s.RefundedPaise);
            var net = gross - commission - fees - refunds;

            var settlement = new Settlement
            {
                SellerProfileId = group.Key,
                PeriodStart = periodStart,
                PeriodEnd = periodEnd,
                GrossSalesPaise = gross,
                CommissionPaise = commission,
                FeesPaise = fees,
                RefundsPaise = refunds,
                NetPayoutPaise = net,
                Status = SettlementStatus.Draft
            };

            _context.Settlements.Add(settlement);
            await _context.SaveChangesAsync(ct);

            foreach (var subOrder in group)
            {
                subOrder.IsSettled = true;
                subOrder.SettlementId = settlement.Id;
            }

            created.Add(settlement);
        }

        await _context.SaveChangesAsync(ct);
        return created;
    }

    public async Task<Settlement> MarkPaidAsync(int settlementId, string payoutReference, CancellationToken ct = default)
    {
        var settlement = await _context.Settlements.FirstOrDefaultAsync(s => s.Id == settlementId, ct)
            ?? throw new KeyNotFoundException($"Settlement {settlementId} not found.");

        settlement.Status = SettlementStatus.Paid;
        settlement.PayoutReference = payoutReference;
        settlement.PaidAt = DateTimeOffset.UtcNow;

        // Balanced double-entry ledger rows for settlement payout
        var txGroupId = Guid.NewGuid();
        if (settlement.NetPayoutPaise > 0)
        {
            _context.LedgerEntries.Add(new LedgerEntry
            {
                TransactionGroupId = txGroupId,
                EntryType = LedgerEntryType.SettlementPayout,
                AccountType = LedgerAccountType.SellerPayable,
                Direction = LedgerDirection.Debit,
                AmountPaise = settlement.NetPayoutPaise,
                SettlementId = settlement.Id,
                Description = $"Seller settlement payout debit ({payoutReference})"
            });

            _context.LedgerEntries.Add(new LedgerEntry
            {
                TransactionGroupId = txGroupId,
                EntryType = LedgerEntryType.SettlementOffset,
                AccountType = LedgerAccountType.Cash,
                Direction = LedgerDirection.Credit,
                AmountPaise = settlement.NetPayoutPaise,
                SettlementId = settlement.Id,
                Description = $"Platform bank payout credit ({payoutReference})"
            });
        }

        await _context.SaveChangesAsync(ct);
        return settlement;
    }
}
