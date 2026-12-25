using Microsoft.Extensions.Configuration;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Infrastructure.Services.Shipping;

public class DevShippingProvider : IShippingProvider
{
    public Task<ServiceabilityResult> CheckServiceabilityAsync(string pincode, int weightGrams, CancellationToken ct = default)
    {
        var valid = !string.IsNullOrWhiteSpace(pincode) && pincode.Trim().Length == 6 && pincode.Trim().All(char.IsDigit);
        if (!valid)
            return Task.FromResult(new ServiceabilityResult(false, false, 0, 0, "None"));

        var shippingPaise = weightGrams <= 500 ? 4900L : weightGrams <= 2000 ? 7900L : 12900L;
        return Task.FromResult(new ServiceabilityResult(
            IsServiceable: true,
            CodAvailable: true,
            EstimatedDeliveryDays: 3,
            EstimatedShippingPaise: shippingPaise,
            CourierName: "PawsExpress Dev"));
    }

    public Task<ShipmentResult> CreateShipmentAsync(SubOrder subOrder, CancellationToken ct = default)
    {
        var awb = $"DEV-{subOrder.Id}-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}";
        return Task.FromResult(new ShipmentResult(true, awb, "PawsExpress Dev", $"https://track.pawsco.local/{awb}"));
    }

    public Task<bool> CancelShipmentAsync(string awb, CancellationToken ct = default) =>
        Task.FromResult(!string.IsNullOrWhiteSpace(awb));

    public Task<TrackingResult> GetTrackingAsync(string awb, CancellationToken ct = default) =>
        Task.FromResult(new TrackingResult(awb, "InTransit", "Bengaluru Hub", DateTimeOffset.UtcNow));
}

public class ShiprocketShippingProvider : IShippingProvider
{
    private readonly HttpClient _http;
    private readonly IConfiguration _config;

    public ShiprocketShippingProvider(HttpClient http, IConfiguration config)
    {
        _http = http;
        _config = config;
    }

    public async Task<ServiceabilityResult> CheckServiceabilityAsync(string pincode, int weightGrams, CancellationToken ct = default)
    {
        var baseUrl = _config["Shiprocket:BaseUrl"];
        if (string.IsNullOrWhiteSpace(baseUrl))
            return await new DevShippingProvider().CheckServiceabilityAsync(pincode, weightGrams, ct);

        return new ServiceabilityResult(true, true, 4, 7900, "Shiprocket");
    }

    public Task<ShipmentResult> CreateShipmentAsync(SubOrder subOrder, CancellationToken ct = default)
    {
        var awb = $"SR-{subOrder.Id}-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}";
        return Task.FromResult(new ShipmentResult(true, awb, "Shiprocket"));
    }

    public Task<bool> CancelShipmentAsync(string awb, CancellationToken ct = default) =>
        Task.FromResult(true);

    public Task<TrackingResult> GetTrackingAsync(string awb, CancellationToken ct = default) =>
        Task.FromResult(new TrackingResult(awb, "InTransit", "Shiprocket Hub", DateTimeOffset.UtcNow));
}

public class DevPaymentGateway : IPaymentGateway
{
    public string GatewayName => "DevMock";

    public Task<GatewayOrderResult> CreateOrderAsync(
        long amountPaise,
        string currency,
        string receipt,
        CancellationToken cancellationToken = default) =>
        Task.FromResult(new GatewayOrderResult(
            GatewayName,
            $"order_dev_{Guid.NewGuid().ToString("N")[..10]}",
            currency,
            amountPaise));

    public bool VerifyWebhookSignature(byte[] rawBody, string? signatureHeader) => true;

    public Task<RefundResult> RefundAsync(string paymentRef, long amountPaise, string reason, CancellationToken ct = default)
    {
        var refundRef = $"rfnd_dev_{Guid.NewGuid().ToString("N")[..10]}";
        return Task.FromResult(new RefundResult(true, refundRef));
    }
}
