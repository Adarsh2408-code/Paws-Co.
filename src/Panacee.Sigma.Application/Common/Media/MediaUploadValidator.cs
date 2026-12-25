using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Common.Media;

public sealed record ValidatedMediaFile(
    string ContentType,
    string Extension,
    ProductMediaType MediaType,
    Stream UploadStream);

public sealed record MediaValidationError(string Message, int StatusCode);

public sealed record MediaValidationResult(
    ValidatedMediaFile? File,
    MediaValidationError? Error)
{
    public bool IsValid => File is not null && Error is null;
}

public static class MediaUploadValidator
{
    public const long MaxImageBytes = 10L * 1024 * 1024; // 10 MB
    public const long MaxVideoBytes = 100L * 1024 * 1024; // 100 MB
    private const int HeaderProbeLength = 12;

    private static readonly Dictionary<string, (string CanonicalMime, string Extension, ProductMediaType MediaType)> AllowedMimeTypes =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["image/jpeg"] = ("image/jpeg", "jpg", ProductMediaType.Image),
            ["image/jpg"] = ("image/jpeg", "jpg", ProductMediaType.Image),
            ["image/png"] = ("image/png", "png", ProductMediaType.Image),
            ["image/webp"] = ("image/webp", "webp", ProductMediaType.Image),
            ["video/mp4"] = ("video/mp4", "mp4", ProductMediaType.Video),
        };

    public static string GenerateRawObjectKey(int productId, string extension)
    {
        var ext = extension.TrimStart('.').ToLowerInvariant();
        return $"raw/{productId}/{Guid.NewGuid():N}.{ext}";
    }

    public static async Task<MediaValidationResult> ValidateAsync(
        Stream stream,
        string? declaredContentType,
        long contentLength,
        CancellationToken cancellationToken = default)
    {
        if (stream is null || !stream.CanRead || contentLength <= 0)
        {
            return Fail("Uploaded file is empty.", 400);
        }

        var normalizedMime = declaredContentType?.Split(';', 2)[0].Trim() ?? string.Empty;
        if (!AllowedMimeTypes.TryGetValue(normalizedMime, out var expected))
        {
            return Fail("Unsupported media MIME type. Allowed types: image/jpeg, image/png, image/webp, video/mp4.", 400);
        }

        var maxBytes = expected.MediaType == ProductMediaType.Video ? MaxVideoBytes : MaxImageBytes;
        if (contentLength > maxBytes)
        {
            var limitMb = maxBytes / (1024 * 1024);
            var kindLabel = expected.MediaType == ProductMediaType.Video ? "Video" : "Image";
            return Fail($"{kindLabel} file exceeds maximum allowed size of {limitMb} MB.", 413);
        }

        var header = new byte[HeaderProbeLength];
        var bytesRead = 0;
        while (bytesRead < HeaderProbeLength)
        {
            var read = await stream.ReadAsync(header.AsMemory(bytesRead, HeaderProbeLength - bytesRead), cancellationToken);
            if (read == 0)
                break;
            bytesRead += read;
        }

        var detected = DetectFormat(header.AsSpan(0, bytesRead));
        if (detected is null)
        {
            return Fail("File content does not match a supported media format (JPEG, PNG, WebP, MP4).", 400);
        }

        if (!string.Equals(detected.Value.CanonicalMime, expected.CanonicalMime, StringComparison.OrdinalIgnoreCase))
        {
            return Fail("File header signature does not match the declared Content-Type.", 400);
        }

        Stream uploadStream;
        if (stream.CanSeek)
        {
            stream.Position = 0;
            uploadStream = stream;
        }
        else
        {
            uploadStream = new PrefixedReadStream(header.AsMemory(0, bytesRead).ToArray(), stream);
        }

        return new MediaValidationResult(
            new ValidatedMediaFile(
                detected.Value.CanonicalMime,
                detected.Value.Extension,
                detected.Value.MediaType,
                uploadStream),
            null);
    }

    public static (string CanonicalMime, string Extension, ProductMediaType MediaType)? DetectFormat(ReadOnlySpan<byte> header)
    {
        // JPEG: FF D8 FF
        if (header.Length >= 3 &&
            header[0] == 0xFF &&
            header[1] == 0xD8 &&
            header[2] == 0xFF)
        {
            return ("image/jpeg", "jpg", ProductMediaType.Image);
        }

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (header.Length >= 8 &&
            header[0] == 0x89 &&
            header[1] == 0x50 &&
            header[2] == 0x4E &&
            header[3] == 0x47 &&
            header[4] == 0x0D &&
            header[5] == 0x0A &&
            header[6] == 0x1A &&
            header[7] == 0x0A)
        {
            return ("image/png", "png", ProductMediaType.Image);
        }

        // WebP: RIFF????WEBP
        if (header.Length >= 12 &&
            header[0] == (byte)'R' &&
            header[1] == (byte)'I' &&
            header[2] == (byte)'F' &&
            header[3] == (byte)'F' &&
            header[8] == (byte)'W' &&
            header[9] == (byte)'E' &&
            header[10] == (byte)'B' &&
            header[11] == (byte)'P')
        {
            return ("image/webp", "webp", ProductMediaType.Image);
        }

        // MP4 / ISO BMFF: ????ftyp
        if (header.Length >= 12 &&
            header[4] == (byte)'f' &&
            header[5] == (byte)'t' &&
            header[6] == (byte)'y' &&
            header[7] == (byte)'p')
        {
            return ("video/mp4", "mp4", ProductMediaType.Video);
        }

        return null;
    }

    private static MediaValidationResult Fail(string message, int statusCode) =>
        new(null, new MediaValidationError(message, statusCode));

    private sealed class PrefixedReadStream : Stream
    {
        private readonly byte[] _prefix;
        private readonly Stream _inner;
        private int _prefixOffset;

        public PrefixedReadStream(byte[] prefix, Stream inner)
        {
            _prefix = prefix;
            _inner = inner;
        }

        public override bool CanRead => true;
        public override bool CanSeek => false;
        public override bool CanWrite => false;
        public override long Length => throw new NotSupportedException();
        public override long Position
        {
            get => throw new NotSupportedException();
            set => throw new NotSupportedException();
        }

        public override void Flush() { }

        public override int Read(byte[] buffer, int offset, int count)
        {
            if (_prefixOffset < _prefix.Length)
            {
                var remaining = _prefix.Length - _prefixOffset;
                var toCopy = Math.Min(remaining, count);
                Array.Copy(_prefix, _prefixOffset, buffer, offset, toCopy);
                _prefixOffset += toCopy;
                return toCopy;
            }

            return _inner.Read(buffer, offset, count);
        }

        public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            if (_prefixOffset < _prefix.Length)
            {
                var remaining = _prefix.Length - _prefixOffset;
                var toCopy = Math.Min(remaining, buffer.Length);
                _prefix.AsMemory(_prefixOffset, toCopy).CopyTo(buffer);
                _prefixOffset += toCopy;
                return toCopy;
            }

            return await _inner.ReadAsync(buffer, cancellationToken);
        }

        public override Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken) =>
            ReadAsync(buffer.AsMemory(offset, count), cancellationToken).AsTask();

        public override long Seek(long offset, SeekOrigin origin) => throw new NotSupportedException();
        public override void SetLength(long value) => throw new NotSupportedException();
        public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
    }
}
