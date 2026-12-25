using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class InternalMediaEndpoints : EndpointGroupBase
{
    public const string SignatureHeaderName = "X-Worker-Signature";
    private const int MaxCallbackBodyBytes = 64 * 1024;
    private const int MaxFailureReasonLength = 500;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public override string GroupName => "internal/media";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(CompleteMediaProcessing, "{mediaId:int}/complete").AllowAnonymous();
    }

    [EndpointName(nameof(CompleteMediaProcessing))]
    [EndpointSummary("Complete Asynchronous Media Processing")]
    [EndpointDescription("HMAC-SHA256 authenticated callback used by pythonWorker to report Ready/Failed status and generated URLs.")]
    public async Task<IResult> CompleteMediaProcessing(
        int mediaId,
        HttpContext httpContext,
        IConfiguration configuration,
        IApplicationDbContext context,
        ILogger<InternalMediaEndpoints> logger,
        CancellationToken cancellationToken)
    {
        var secret = configuration["MediaWorker:CallbackSecret"];
        if (string.IsNullOrWhiteSpace(secret))
        {
            logger.LogError("MediaWorker:CallbackSecret is not configured. Rejecting callback for MediaId={MediaId}", mediaId);
            return TypedResults.Unauthorized();
        }

        if (httpContext.Request.ContentLength is > MaxCallbackBodyBytes)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status413PayloadTooLarge,
                title: "Payload Too Large",
                detail: "Callback payload exceeds maximum allowed size.");
        }

        var rawBytes = await ReadBodyBoundedAsync(httpContext.Request.Body, MaxCallbackBodyBytes, cancellationToken);
        if (rawBytes is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status413PayloadTooLarge,
                title: "Payload Too Large",
                detail: "Callback payload exceeds maximum allowed size.");
        }

        var signatureHeader = httpContext.Request.Headers[SignatureHeaderName].FirstOrDefault();
        if (!VerifyHmacSignature(rawBytes, signatureHeader, secret))
        {
            logger.LogWarning("Invalid or missing X-Worker-Signature for MediaId={MediaId}", mediaId);
            return TypedResults.Unauthorized();
        }

        MediaCompletionCallbackRequest? payload;
        try
        {
            payload = JsonSerializer.Deserialize<MediaCompletionCallbackRequest>(rawBytes, JsonOptions);
        }
        catch (JsonException)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Payload",
                detail: "Callback payload is not valid JSON.");
        }

        if (payload is null || string.IsNullOrWhiteSpace(payload.Status))
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Payload",
                detail: "Callback status is required.");
        }

        var media = await context.ProductMedias
            .FirstOrDefaultAsync(m => m.Id == mediaId, cancellationToken);

        if (media is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Media Not Found",
                detail: "The specified media item does not exist.");
        }

        var statusNormalized = payload.Status.Trim();
        if (string.Equals(statusNormalized, "Ready", StringComparison.OrdinalIgnoreCase))
        {
            media.ProcessingStatus = MediaProcessingStatus.Ready;
            media.ThumbUrl = payload.ThumbUrl;
            media.CardUrl = payload.CardUrl;
            media.FullUrl = payload.FullUrl;
            media.VideoUrl = payload.VideoUrl;
            media.FailureReason = null;
        }
        else if (string.Equals(statusNormalized, "Failed", StringComparison.OrdinalIgnoreCase))
        {
            media.ProcessingStatus = MediaProcessingStatus.Failed;
            media.FailureReason = Truncate(payload.FailureReason, MaxFailureReasonLength) ?? "Media processing failed.";
        }
        else
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Status",
                detail: "Status must be 'Ready' or 'Failed'.");
        }

        await context.SaveChangesAsync(cancellationToken);

        logger.LogInformation(
            "Updated media processing status. MediaId={MediaId}, Status={Status}",
            media.Id,
            media.ProcessingStatus);

        return TypedResults.Ok(new MediaCompletionResponse(
            media.Id,
            media.ProcessingStatus.ToString(),
            media.ThumbUrl,
            media.CardUrl,
            media.FullUrl,
            media.VideoUrl,
            media.FailureReason));
    }

    public static string ComputeHmacSignature(ReadOnlySpan<byte> rawBody, string secret)
    {
        var keyBytes = Encoding.UTF8.GetBytes(secret);
        var hash = HMACSHA256.HashData(keyBytes, rawBody);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    public static bool VerifyHmacSignature(ReadOnlySpan<byte> rawBody, string? providedSignature, string secret)
    {
        if (string.IsNullOrWhiteSpace(providedSignature) || string.IsNullOrWhiteSpace(secret))
            return false;

        var candidate = providedSignature.Trim();
        if (candidate.StartsWith("sha256=", StringComparison.OrdinalIgnoreCase))
        {
            candidate = candidate[7..];
        }

        var expectedHex = ComputeHmacSignature(rawBody, secret);
        var expectedBytes = Encoding.UTF8.GetBytes(expectedHex);
        var candidateBytes = Encoding.UTF8.GetBytes(candidate.ToLowerInvariant());

        return CryptographicOperations.FixedTimeEquals(expectedBytes, candidateBytes);
    }

    private static async Task<byte[]?> ReadBodyBoundedAsync(Stream body, int maxBytes, CancellationToken cancellationToken)
    {
        using var ms = new MemoryStream();
        var buffer = new byte[8192];
        int totalRead = 0;

        while (true)
        {
            var read = await body.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken);
            if (read == 0)
                break;

            totalRead += read;
            if (totalRead > maxBytes)
                return null;

            ms.Write(buffer, 0, read);
        }

        return ms.ToArray();
    }

    private static string? Truncate(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        var trimmed = value.Trim();
        return trimmed.Length <= maxLength ? trimmed : trimmed[..maxLength];
    }
}

public sealed record MediaCompletionCallbackRequest(
    string Status,
    string? ThumbUrl = null,
    string? CardUrl = null,
    string? FullUrl = null,
    string? VideoUrl = null,
    string? FailureReason = null);

public sealed record MediaCompletionResponse(
    int MediaId,
    string ProcessingStatus,
    string? ThumbUrl,
    string? CardUrl,
    string? FullUrl,
    string? VideoUrl,
    string? FailureReason);
