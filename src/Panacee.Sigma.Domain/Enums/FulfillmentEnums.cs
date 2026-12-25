namespace Panacee.Sigma.Domain.Enums;

public enum SubOrderStatus
{
    PendingConfirmation = 1,
    Confirmed = 2,
    Packed = 3,
    Shipped = 4,
    Delivered = 5,
    Cancelled = 6,
    ReturnRequested = 7,
    Returned = 8,
    Refunded = 9
}

public enum PaymentMethod
{
    Prepaid = 1,
    Cod = 2
}

public enum ReturnRequestStatus
{
    Requested = 1,
    Approved = 2,
    Rejected = 3,
    Refunded = 4
}

public enum LedgerEntryType
{
    SaleCredit = 1,
    CommissionDebit = 2,
    FeeDebit = 3,
    RefundDebit = 4,
    SettlementPayout = 5,
    SettlementOffset = 6
}

public enum SettlementStatus
{
    Draft = 1,
    Approved = 2,
    Paid = 3
}
