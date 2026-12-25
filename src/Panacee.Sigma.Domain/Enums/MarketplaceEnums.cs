namespace Panacee.Sigma.Domain.Enums;

public enum PetSpecies
{
    Dog = 0,
    Cat = 1,
    Bird = 2,
    Fish = 3,
    SmallPet = 4
}

public enum PetLifeStage
{
    PuppyKitten = 0,
    Adult = 1,
    Senior = 2,
    AllStages = 3
}

public enum PetBreedSize
{
    Toy = 0,
    Small = 1,
    Medium = 2,
    Large = 3,
    AllSizes = 4
}

public enum ProductStatus
{
    Draft = 0,
    PendingReview = 1,
    Active = 2,
    Archived = 3
}

public enum ProductMediaType
{
    Image = 0,
    Video = 1
}

public enum MediaProcessingStatus
{
    Pending = 0,
    Processing = 1,
    Ready = 2,
    Failed = 3
}

public enum MediaStatus
{
    Pending = 0,
    Processing = 1,
    Ready = 2,
    Failed = 3
}

public enum PaymentMethod
{
    Prepaid = 0,
    Cod = 1
}

public enum PaymentStatus
{
    Pending = 0,
    Authorized = 1,
    Captured = 2,
    Failed = 3,
    Refunded = 4,
    CodPending = 5,
    CodCollected = 6
}

public enum SubOrderStatus
{
    PendingPayment = 0,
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

public enum WebhookProcessingStatus
{
    Received = 0,
    Processed = 1,
    Failed = 2
}

public enum ReturnRequestStatus
{
    Requested = 0,
    Approved = 1,
    Rejected = 2,
    PickedUp = 3,
    Refunded = 4
}

public enum LedgerEntryType
{
    BuyerPayment = 0,
    PlatformCommission = 1,
    GatewayFee = 2,
    ShippingFee = 3,
    SellerPayable = 4,
    Refund = 5,
    CodRemittance = 6,
    SettlementPayout = 7,
    SaleCredit = 8,
    CommissionDebit = 9,
    FeeDebit = 10,
    RefundDebit = 11,
    SettlementOffset = 12
}

public enum LedgerAccountType
{
    Cash = 0,
    BuyerReceivable = 1,
    SellerPayable = 2,
    PlatformRevenue = 3,
    TaxLiability = 4,
    GatewayExpense = 5
}

public enum LedgerDirection
{
    Debit = 0,
    Credit = 1
}

public enum SettlementStatus
{
    Draft = 0,
    Approved = 1,
    Paid = 2
}

public enum OutboxEventStatus
{
    Pending = 0,
    Processed = 1,
    Failed = 2
}

public enum CouponDiscountType
{
    FlatPaise = 0,
    PercentBps = 1,
    Percent = 1
}
