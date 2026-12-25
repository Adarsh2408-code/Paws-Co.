namespace Panacee.Sigma.Application.Common.Interfaces;

public sealed record GatewayOrderResult(
    string GatewayName,
    string ExternalOrderId,
    string Currency,
    long AmountPaise,
    string? RawResponseJson = null);

public interface IPaymentGateway
{
    string GatewayName { get; }

    Task<GatewayOrderResult> CreateOrderAsync(
        long amountPaise,
        string currency,
        string receipt,
        CancellationToken cancellationToken = default);

    bool VerifyWebhookSignature(byte[] rawBody, string? signatureHeader);

    Task<RefundResult> RefundAsync(
        string paymentRef,
        long amountPaise,
        string reason,
        CancellationToken ct = default) =>
        Task.FromResult(new RefundResult(true, $"rfnd_{Guid.NewGuid():N}"));
}
