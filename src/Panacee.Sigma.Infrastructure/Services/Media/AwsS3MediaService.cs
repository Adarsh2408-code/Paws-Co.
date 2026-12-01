using Amazon.S3;
using Amazon.S3.Model;
using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net;
using System.Text.RegularExpressions;

namespace Panacee.Sigma.Infrastructure.Services.Media;

public class AwsS3MediaService : IAwsMediaService
{
    private const int MaxBase64Bytes = 20_000_000;

    private readonly IAmazonS3 _amazonS3;
    private readonly ILogger<AwsS3MediaService> _logger;
    private readonly string _bucketName;
    private readonly string _region;
    private readonly string? _publicBaseUrl;
    private readonly FileExtensionContentTypeProvider _contentTypeProvider;

    public AwsS3MediaService(
        IAmazonS3 amazonS3,
        IConfiguration configuration,
        ILogger<AwsS3MediaService> logger)
    {
        _amazonS3 = amazonS3;
        _logger = logger;
        _bucketName = configuration["AwsS3:BucketName"] ?? throw new InvalidOperationException("AwsS3:BucketName is not configured.");
        _region = configuration["AwsS3:Region"] ?? "eu-north-1";
        _publicBaseUrl = configuration["AwsS3:PublicBaseUrl"];
        _contentTypeProvider = new FileExtensionContentTypeProvider();
    }

    public async Task<AwsMediaUploadResult> UploadMediaAsync(Stream stream, string fileName, string folder = "uploads")
    {
        if (stream is null)
            throw new ArgumentNullException(nameof(stream));
        if (!stream.CanRead)
            throw new ArgumentException("Input stream must be readable.", nameof(stream));
        if (stream.CanSeek && stream.Length == 0)
            throw new ArgumentException("File content cannot be empty.", nameof(stream));

        var safeFileName = Path.GetFileName(fileName);
        var safeFolder = SanitizeFolder(folder);
        var objectKey = $"{safeFolder}/{DateTime.UtcNow:yyyyMMdd}/{Guid.NewGuid():N}-{safeFileName}";

        if (!_contentTypeProvider.TryGetContentType(safeFileName, out var contentType))
        {
            contentType = "application/octet-stream";
        }

        if (stream.CanSeek)
        {
            stream.Position = 0;
        }

        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = objectKey,
            InputStream = stream,
            ContentType = contentType,
            AutoCloseStream = false
        };

        if (stream.CanSeek)
        {
            request.Headers.ContentLength = stream.Length;
        }

        _logger.LogInformation("Uploading S3 object {ObjectKey} to bucket {BucketName}", objectKey, _bucketName);
        await _amazonS3.PutObjectAsync(request);

        var url = BuildObjectUrl(objectKey);
        return new AwsMediaUploadResult(url, objectKey);
    }

    public async Task<AwsMediaUploadResult> UploadMediaAsync(string base64File, string fileName, string folder = "uploads")
    {
        if (string.IsNullOrWhiteSpace(base64File))
            throw new ArgumentException("Base64 file is required.", nameof(base64File));
        if (string.IsNullOrWhiteSpace(fileName))
            throw new ArgumentException("File name is required.", nameof(fileName));

        var normalized = base64File;
        var commaIndex = base64File.IndexOf(',');
        if (base64File.StartsWith("data:", StringComparison.OrdinalIgnoreCase) && commaIndex >= 0)
        {
            normalized = base64File[(commaIndex + 1)..];
        }

        var estimatedBytes = EstimateBase64DecodedLength(normalized);
        if (estimatedBytes <= 0)
            throw new ArgumentException("Invalid base64 payload.", nameof(base64File));
        if (estimatedBytes > MaxBase64Bytes)
            throw new ArgumentException($"Base64 payload exceeds max allowed size of {MaxBase64Bytes / (1024 * 1024)}MB.", nameof(base64File));

        var fileBytes = Convert.FromBase64String(normalized);
        using var stream = new MemoryStream(fileBytes);
        return await UploadMediaAsync(stream, fileName, folder);
    }

    public async Task<AwsMediaDownloadResult> GetMediaAsync(string objectKey)
    {
        if (string.IsNullOrWhiteSpace(objectKey))
            throw new ArgumentException("Object key is required.", nameof(objectKey));

        try
        {
            var response = await _amazonS3.GetObjectAsync(new GetObjectRequest
            {
                BucketName = _bucketName,
                Key = objectKey
            });

            using (response)
            using (response.ResponseStream)
            {
                var memoryStream = new MemoryStream();
                await response.ResponseStream.CopyToAsync(memoryStream);
                memoryStream.Position = 0;

                var contentType = !string.IsNullOrWhiteSpace(response.Headers.ContentType)
                    ? response.Headers.ContentType
                    : "application/octet-stream";

                var fileName = Path.GetFileName(objectKey);
                return new AwsMediaDownloadResult(memoryStream, contentType, fileName);
            }
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound || ex.ErrorCode == "NoSuchKey")
        {
            throw new FileNotFoundException($"S3 object '{objectKey}' was not found in bucket '{_bucketName}'.", ex);
        }
    }

    private string BuildObjectUrl(string objectKey)
    {
        if (!string.IsNullOrWhiteSpace(_publicBaseUrl))
        {
            var trimmed = _publicBaseUrl.TrimEnd('/');
            return $"{trimmed}/{Uri.EscapeDataString(objectKey).Replace("%2F", "/", StringComparison.OrdinalIgnoreCase)}";
        }

        var encodedKey = Uri.EscapeDataString(objectKey).Replace("%2F", "/", StringComparison.OrdinalIgnoreCase);
        return $"https://{_bucketName}.s3.{_region}.amazonaws.com/{encodedKey}";
    }

    private static string SanitizeFolder(string folder)
    {
        var candidate = string.IsNullOrWhiteSpace(folder) ? "uploads" : folder.Trim();
        candidate = candidate.Replace("\\", "/");
        candidate = Regex.Replace(candidate, "/{2,}", "/");
        candidate = candidate.Trim('/');
        return string.IsNullOrWhiteSpace(candidate) ? "uploads" : candidate;
    }

    private static int EstimateBase64DecodedLength(string normalizedBase64)
    {
        var input = normalizedBase64.Trim();
        if (input.Length == 0)
            return 0;

        var padding = 0;
        if (input.EndsWith("==", StringComparison.Ordinal))
            padding = 2;
        else if (input.EndsWith("=", StringComparison.Ordinal))
            padding = 1;

        return (input.Length * 3 / 4) - padding;
    }
}
