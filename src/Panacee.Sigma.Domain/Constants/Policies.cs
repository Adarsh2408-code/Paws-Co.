namespace Panacee.Sigma.Domain.Constants;

public abstract class Policies
{
    public const string CanPurge = nameof(CanPurge);

    // Marketplace policies
    public const string SellerApprove = nameof(SellerApprove);
    public const string SellerSuspend = nameof(SellerSuspend);
    public const string ProductModerate = nameof(ProductModerate);
    public const string OrderViewAll = nameof(OrderViewAll);
    public const string OrderRefund = nameof(OrderRefund);
    public const string SettlementRun = nameof(SettlementRun);
    public const string SettlementApprove = nameof(SettlementApprove);
    public const string SectorConfigure = nameof(SectorConfigure);
    public const string FeatureFlagManage = nameof(FeatureFlagManage);

    public const string IsApprovedSeller = nameof(IsApprovedSeller);
}
