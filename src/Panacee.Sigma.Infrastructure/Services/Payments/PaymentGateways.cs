using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Infrastructure.Services.Payments;

public sealed class RazorpayPaymentGateway : IPaymentGateway
{
    private readonly HttpClient _httpClient;
    private readonly string _keyId;
    private readonly string _keySecret;
    private readonly string _webhookSecret;

    public string GatewayName => "Razorpay";

    public RazorpayPaymentGateway(HttpClient httpClient, IConfiguration configuration)
    {
        _httpClient = httpClient;
        _keyId = configuration["Razorpay:KeyId"] ?? string.Empty;
        _keySecret = configuration["Razorpay:KeySecret"] ?? string.Empty;
        _webhookSecret = configuration["Razorpay:WebhookSecret"] ?? string.Empty;
    }

    public async Task<GatewayOrderResult> CreateOrderAsync(
        long amountPaise,
        string currency,
        string receipt,
        CancellationToken cancellationToken = default)
    {
        var authBytes = Encoding.ASCII.GetBytes($"{_keyId}:{_keySecret}");
        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.razorpay.com/v1/orders");
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(authBytes));
        request.Content = new StringContent(
            JsonSerializer.Serialize(new { amount = amountPaise, currency, receipt }),
            Encoding.UTF8,
            "application/json");

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        response.EnsureSuccessStatusCode();

        using var doc = JsonDocument.Parse(body);
        var externalId = doc.RootElement.GetProperty("id").GetString() ?? string.Empty;

        return new GatewayOrderResult(GatewayName, externalId, currency, amountPaise, body);
    }

    public bool VerifyWebhookSignature(byte[] rawBody, string? signatureHeader)
    {
        if (string.IsNullOrWhiteSpace(signatureHeader) || string.IsNullOrWhiteSpace(_webhookSecret))
        {
            return false;
        }

        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_webhookSecret));
        var computed = Convert.ToHexString(hmac.ComputeHash(rawBody)).ToLowerInvariant();
        var provided = signatureHeader.Trim().ToLowerInvariant();

        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(computed),
            Encoding.UTF8.GetBytes(provided));
    }
}

public sealed class MockPaymentGateway : IPaymentGateway
{
    public const string DevWebhookSecret = "dev-mock-webhook-secret";

    public string GatewayName => "MockRazorpay";

    public Task<GatewayOrderResult> CreateOrderAsync(
        long amountPaise,
        string currency,
        string receipt,
        CancellationToken cancellationToken = default)
    {
        var id = $"order_mock_{Guid.NewGuid():N}"[..24];
        var raw = JsonSerializer.Serialize(new { id, amount = amountPaise, currency, receipt, status = "created" });
        return Task.FromResult(new GatewayOrderResult(GatewayName, id, currency, amountPaise, raw));
    }

    public bool VerifyWebhookSignature(byte[] rawBody, string? signatureHeader)
    {
        if (string.IsNullOrWhiteSpace(signatureHeader))
        {
            return false;
        }

        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(DevWebhookSecret));
        var computed = Convert.ToHexString(hmac.ComputeHash(rawBody)).ToLowerInvariant();
        var provided = signatureHeader.Trim().ToLowerInvariant();

        return CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(computed),
            Encoding.UTF8.GetBytes(provided));
    }

    public static string ComputeSignature(byte[] rawBody)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(DevWebhookSecret));
        return Convert.ToHexString(hmac.ComputeHash(rawBody)).ToLowerInvariant();
    }
}
