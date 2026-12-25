using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Common.Interfaces;

public record ServiceabilityResult(
    bool IsServiceable,
    bool CodAvailable,
    int EstimatedDeliveryDays,
    long EstimatedShippingPaise,
    string CourierName);

public record ShipmentResult(
    bool Succeeded,
    string Awb,
    string CourierName,
    string? TrackingUrl = null,
    string? Error = null);

public record TrackingResult(
    string Awb,
    string Status,
    string? CurrentLocation,
    DateTimeOffset? LastUpdated);

public interface IShippingProvider
{
    Task<ServiceabilityResult> CheckServiceabilityAsync(string pincode, int weightGrams, CancellationToken ct = default);
    Task<ShipmentResult> CreateShipmentAsync(SubOrder subOrder, CancellationToken ct = default);
    Task<bool> CancelShipmentAsync(string awb, CancellationToken ct = default);
    Task<TrackingResult> GetTrackingAsync(string awb, CancellationToken ct = default);
}

public record RefundResult(bool Succeeded, string RefundRef, string? Error = null);

public interface IPaymentGateway
{
    Task<RefundResult> RefundAsync(string paymentRef, long amountPaise, string reason, CancellationToken ct = default);
}
