namespace Panacee.Sigma.Application.Common.Media;

public static class MediaQueueConstants
{
    public const string ProcessQueue = "media.process";
    public const string DeadLetterExchange = "media.dlx";
    public const string DeadLetterQueue = "media.process.dlq";
    public const string DeadLetterRoutingKey = "media.process.dlq";
}

public sealed record MediaProcessJobMessage(
    int MediaId,
    int ProductId,
    string Type,
    string StorageKey,
    string SourceUrl,
    string ContentType,
    string? CallbackUrl,
    DateTimeOffset TimestampUtc);
