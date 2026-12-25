namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IAwsMediaService
{
    Task<AwsMediaUploadResult> UploadMediaAsync(Stream stream, string fileName, string folder = "uploads");
    Task<AwsMediaUploadResult> UploadStreamAsync(Stream stream, string objectKey, string contentType, CancellationToken cancellationToken = default);
    Task<AwsMediaDownloadResult> GetMediaAsync(string objectKey);
}

public sealed record AwsMediaUploadResult(string Url, string Key);
public sealed record AwsMediaDownloadResult(Stream Stream, string ContentType, string FileName);
