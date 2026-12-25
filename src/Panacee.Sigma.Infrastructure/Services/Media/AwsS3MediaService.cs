using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Panacee.Sigma.Application.Common.Interfaces;
using System.Net;
using System.Text.RegularExpressions;

namespace Panacee.Sigma.Infrastructure.Services.Media;

public class AwsS3MediaService : IAwsMediaService
{
    private readonly IAmazonS3 _amazonS3;
    private readonly ILogger<AwsS3MediaService> _logger;
    private readonly string _bucketName;
    private readonly string _region;
    private readonly string? _publicBaseUrl;
    private readonly string? _serviceUrl;
    private readonly bool _forcePathStyle;
    private readonly FileExtensionContentTypeProvider _contentTypeProvider;

    public AwsS3MediaService(
        IAmazonS3 amazonS3,
        IConfiguration configuration,
        ILogger<AwsS3MediaService> logger)
    {
        _amazonS3 = amazonS3;
        _logger = logger;
        _bucketName = configuration["AwsS3:BucketName"]
            ?? throw new InvalidOperationException("AwsS3:BucketName is not configured.");
        _region = configuration["AwsS3:Region"] ?? "eu-north-1";
        _publicBaseUrl = configuration["AwsS3:PublicBaseUrl"];
        _serviceUrl = configuration["AwsS3:ServiceURL"];
        _forcePathStyle = bool.TryParse(configuration["AwsS3:ForcePathStyle"], out var fps) && fps;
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

        var safeExt = Path.GetExtension(Path.GetFileName(fileName ?? string.Empty)).ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(safeExt) || !Regex.IsMatch(safeExt, @"^\.[a-z0-9]{1,8}$"))
        {
            safeExt = ".bin";
        }

        var safeFolder = SanitizeFolder(folder);
        var objectKey = $"{safeFolder}/{Guid.NewGuid():N}{safeExt}";

        if (!_contentTypeProvider.TryGetContentType($"file{safeExt}", out var contentType))
        {
            contentType = "application/octet-stream";
        }

        return await UploadStreamAsync(stream, objectKey, contentType);
    }

    public async Task<AwsMediaUploadResult> UploadStreamAsync(
        Stream stream,
        string objectKey,
        string contentType,
        CancellationToken cancellationToken = default)
    {
        if (stream is null)
            throw new ArgumentNullException(nameof(stream));
        if (!stream.CanRead)
            throw new ArgumentException("Input stream must be readable.", nameof(stream));
        if (string.IsNullOrWhiteSpace(objectKey))
            throw new ArgumentException("Object key is required.", nameof(objectKey));
        if (stream.CanSeek && stream.Length == 0)
            throw new ArgumentException("File content cannot be empty.", nameof(stream));

        var normalizedKey = objectKey.Trim().TrimStart('/').Replace("\\", "/");
        if (normalizedKey.Contains("..", StringComparison.Ordinal))
            throw new ArgumentException("Object key cannot contain path traversal segments.", nameof(objectKey));

        var request = new PutObjectRequest
        {
            BucketName = _bucketName,
            Key = normalizedKey,
            InputStream = stream,
            ContentType = string.IsNullOrWhiteSpace(contentType) ? "application/octet-stream" : contentType,
            AutoCloseStream = false,
            // Cloudflare R2 and some S3-compatible providers require disabling payload signing for streaming uploads
            DisablePayloadSigning = !string.IsNullOrWhiteSpace(_serviceUrl)
        };

        if (stream.CanSeek)
        {
            request.Headers.ContentLength = stream.Length;
        }

        _logger.LogInformation("Streaming S3 object {ObjectKey} to bucket {BucketName}", normalizedKey, _bucketName);
        await _amazonS3.PutObjectAsync(request, cancellationToken);

        var url = BuildObjectUrl(normalizedKey);
        return new AwsMediaUploadResult(url, normalizedKey);
    }

    public async Task<AwsMediaDownloadResult> GetMediaAsync(string objectKey)
    {
        if (string.IsNullOrWhiteSpace(objectKey))
            throw new ArgumentException("Object key is required.", nameof(objectKey));

        var normalizedKey = objectKey.Trim().TrimStart('/').Replace("\\", "/");
        if (normalizedKey.Contains("..", StringComparison.Ordinal))
            throw new ArgumentException("Invalid object key.", nameof(objectKey));

        try
        {
            var response = await _amazonS3.GetObjectAsync(new GetObjectRequest
            {
                BucketName = _bucketName,
                Key = normalizedKey
            });

            var contentType = !string.IsNullOrWhiteSpace(response.Headers.ContentType)
                ? response.Headers.ContentType
                : "application/octet-stream";

            var fileName = Path.GetFileName(normalizedKey);
            var stream = new DisposingResponseStream(response, response.ResponseStream);
            return new AwsMediaDownloadResult(stream, contentType, fileName);
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound || ex.ErrorCode == "NoSuchKey")
        {
            throw new FileNotFoundException("Requested media object was not found.", ex);
        }
    }

    internal string BuildObjectUrl(string objectKey)
    {
        var encodedKey = Uri.EscapeDataString(objectKey).Replace("%2F", "/", StringComparison.OrdinalIgnoreCase);

        if (!string.IsNullOrWhiteSpace(_publicBaseUrl))
        {
            return $"{_publicBaseUrl.TrimEnd('/')}/{encodedKey}";
        }

        if (!string.IsNullOrWhiteSpace(_serviceUrl))
        {
            var trimmedServiceUrl = _serviceUrl.TrimEnd('/');
            if (_forcePathStyle)
            {
                return $"{trimmedServiceUrl}/{_bucketName}/{encodedKey}";
            }

            if (Uri.TryCreate(trimmedServiceUrl, UriKind.Absolute, out var serviceUri))
            {
                var path = serviceUri.AbsolutePath.TrimEnd('/');
                return $"{serviceUri.Scheme}://{_bucketName}.{serviceUri.Authority}{path}/{encodedKey}";
            }
        }

        return $"https://{_bucketName}.s3.{_region}.amazonaws.com/{encodedKey}";
    }

    private static string SanitizeFolder(string folder)
    {
        var candidate = string.IsNullOrWhiteSpace(folder) ? "uploads" : folder.Trim();
        candidate = candidate.Replace("\\", "/");
        candidate = Regex.Replace(candidate, "/{2,}", "/");
        candidate = candidate.Trim('/');
        if (string.IsNullOrWhiteSpace(candidate) || candidate.Contains("..", StringComparison.Ordinal))
            return "uploads";
        return candidate;
    }

    private sealed class DisposingResponseStream : Stream
    {
        private readonly IDisposable _owner;
        private readonly Stream _inner;

        public DisposingResponseStream(IDisposable owner, Stream inner)
        {
            _owner = owner;
            _inner = inner;
        }

        public override bool CanRead => _inner.CanRead;
        public override bool CanSeek => _inner.CanSeek;
        public override bool CanWrite => _inner.CanWrite;
        public override long Length => _inner.Length;
        public override long Position
        {
            get => _inner.Position;
            set => _inner.Position = value;
        }

        public override void Flush() => _inner.Flush();
        public override Task FlushAsync(CancellationToken cancellationToken) => _inner.FlushAsync(cancellationToken);
        public override int Read(byte[] buffer, int offset, int count) => _inner.Read(buffer, offset, count);
        public override ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default) => _inner.ReadAsync(buffer, cancellationToken);
        public override Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken) => _inner.ReadAsync(buffer, offset, count, cancellationToken);
        public override long Seek(long offset, SeekOrigin origin) => _inner.Seek(offset, origin);
        public override void SetLength(long value) => _inner.SetLength(value);
        public override void Write(byte[] buffer, int offset, int count) => _inner.Write(buffer, offset, count);

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                _inner.Dispose();
                _owner.Dispose();
            }
            base.Dispose(disposing);
        }

        public override async ValueTask DisposeAsync()
        {
            await _inner.DisposeAsync();
            _owner.Dispose();
            await base.DisposeAsync();
        }
    }
}
