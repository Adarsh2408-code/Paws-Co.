namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IAwsMediaService
{
    Task<AwsMediaUploadResult> UploadMediaAsync(Stream stream, string fileName, string folder = "uploads");
    Task<AwsMediaUploadResult> UploadMediaAsync(string base64File, string fileName, string folder = "uploads");
    Task<AwsMediaDownloadResult> GetMediaAsync(string objectKey);
}

public sealed record AwsMediaUploadResult(string Url, string Key);
public sealed record AwsMediaDownloadResult(Stream Stream, string ContentType, string FileName);
