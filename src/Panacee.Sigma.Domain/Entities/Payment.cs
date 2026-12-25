using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class Payment : BaseAuditableEntity
{
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public string GatewayName { get; set; } = string.Empty;
    public string? ExternalOrderId { get; set; }
    public string? ExternalPaymentId { get; set; }
    public long AmountPaise { get; set; }
    public string Currency { get; set; } = "INR";
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public string? RawResponseJson { get; set; }
}

public class WebhookEvent : BaseAuditableEntity
{
    public string Provider { get; set; } = string.Empty;
    public string ExternalEventId { get; set; } = string.Empty;
    public string EventType { get; set; } = string.Empty;
    public string PayloadHash { get; set; } = string.Empty;
    public WebhookProcessingStatus ProcessingStatus { get; set; } = WebhookProcessingStatus.Received;
    public DateTimeOffset? ProcessedAt { get; set; }
    public string? ErrorMessage { get; set; }
}

public class Shipment : BaseAuditableEntity
{
    public int SubOrderId { get; set; }
    public SubOrder SubOrder { get; set; } = null!;
    public string Provider { get; set; } = string.Empty;
    public string? ExternalShipmentId { get; set; }
    public string? AwbNumber { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? TrackingUrl { get; set; }
    public DateTimeOffset? LastSyncedAt { get; set; }
}
