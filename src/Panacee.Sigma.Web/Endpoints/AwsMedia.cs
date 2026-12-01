using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Web.Endpoints;

public class AwsMedia : EndpointGroupBase
{
    private const long MaxUploadBytes = 100_000_000; // ~95.4 MiB
    private const int MaxBase64Bytes = 20_000_000; // base64 path is intentionally stricter

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(AwsUpload, "upload").DisableAntiforgery();
        groupBuilder.MapPost(AwsUploadBase64, "upload-base64");
        groupBuilder.MapGet(AwsGetMedia, "get/{*key}");
    }

    [EndpointName(nameof(AwsUpload))]
    [EndpointSummary("Upload Media File To AWS S3")]
    [RequestSizeLimit(MaxUploadBytes)]
    [EndpointDescription("Uploads an image or video file to AWS S3.")]
    public async Task<IResult> AwsUpload(
        IAwsMediaService awsMediaService,
        IFormFile? file,
        [FromQuery] string? folder,
        ILogger<AwsMedia> logger)
    {
        if (file is null || file.Length == 0)
            return TypedResults.BadRequest("No file uploaded.");
        if (file.Length > MaxUploadBytes)
            return TypedResults.BadRequest($"File exceeds max upload size of {MaxUploadBytes / (1024 * 1024)}MB.");

        try
        {
            logger.LogInformation("Starting AWS multipart upload for {FileName}. Size={Size} bytes", file.FileName, file.Length);
            await using var stream = file.OpenReadStream();
            var result = await awsMediaService.UploadMediaAsync(stream, file.FileName, folder ?? "uploads");
            logger.LogInformation("Completed AWS multipart upload for {FileName}. Key={Key}", file.FileName, result.Key);

            return TypedResults.Ok(new { result.Url, result.Key });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in AWS Upload endpoint for {FileName}", file.FileName);
            return TypedResults.Problem(detail: ex.Message, title: "AWS Media Upload Failed");
        }
    }

    [EndpointName(nameof(AwsUploadBase64))]
    [EndpointSummary("Upload Base64 Media To AWS S3")]
    [EndpointDescription("Uploads a base64 encoded image/video to AWS S3.")]
    public async Task<IResult> AwsUploadBase64(
        IAwsMediaService awsMediaService,
        [FromBody] AwsUploadBase64Request request,
        ILogger<AwsMedia> logger)
    {
        if (string.IsNullOrWhiteSpace(request.Base64File))
            return TypedResults.BadRequest("No file data provided.");
        if (string.IsNullOrWhiteSpace(request.FileName))
            return TypedResults.BadRequest("FileName is required.");

        try
        {
            var estimatedBytes = EstimateBase64DecodedLength(request.Base64File);
            if (estimatedBytes <= 0)
                return TypedResults.BadRequest("Invalid base64 input.");
            if (estimatedBytes > MaxBase64Bytes)
                return TypedResults.BadRequest($"Base64 payload exceeds max allowed size of {MaxBase64Bytes / (1024 * 1024)}MB.");

            logger.LogInformation("Starting AWS base64 upload for {FileName}. EstimatedDecodedBytes={Size}", request.FileName, estimatedBytes);
            var result = await awsMediaService.UploadMediaAsync(request.Base64File, request.FileName, request.Folder ?? "uploads");
            logger.LogInformation("Completed AWS base64 upload for {FileName}. Key={Key}", request.FileName, result.Key);
            return TypedResults.Ok(new { result.Url, result.Key });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in AWS UploadBase64 endpoint for {FileName}", request.FileName);
            return TypedResults.Problem(detail: ex.Message, title: "AWS Media Upload Failed");
        }
    }

    [EndpointName(nameof(AwsGetMedia))]
    [EndpointSummary("Get Media From AWS S3")]
    [EndpointDescription("Gets media from AWS S3 by object key.")]
    public async Task<Results<FileStreamHttpResult, NotFound<string>, BadRequest<string>, ProblemHttpResult>> AwsGetMedia(
        IAwsMediaService awsMediaService,
        [FromRoute] string key,
        ILogger<AwsMedia> logger,
        [FromQuery] bool download = false)
    {
        if (string.IsNullOrWhiteSpace(key))
            return TypedResults.BadRequest("S3 object key is required.");

        try
        {
            var media = await awsMediaService.GetMediaAsync(key);
            return TypedResults.File(
                media.Stream,
                media.ContentType,
                download ? media.FileName : null,
                enableRangeProcessing: true);
        }
        catch (FileNotFoundException)
        {
            return TypedResults.NotFound("Media not found.");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in AWS GetMedia endpoint for key {Key}", key);
            return TypedResults.Problem(detail: ex.Message, title: "AWS Media Retrieval Failed");
        }
    }

    private static int EstimateBase64DecodedLength(string base64)
    {
        var normalized = base64;
        var commaIndex = base64.IndexOf(',');
        if (base64.StartsWith("data:", StringComparison.OrdinalIgnoreCase) && commaIndex >= 0)
        {
            normalized = base64[(commaIndex + 1)..];
        }

        normalized = normalized.Trim();
        if (normalized.Length == 0)
            return 0;

        var padding = 0;
        if (normalized.EndsWith("==", StringComparison.Ordinal))
            padding = 2;
        else if (normalized.EndsWith("=", StringComparison.Ordinal))
            padding = 1;

        return (normalized.Length * 3 / 4) - padding;
    }
}

public record AwsUploadBase64Request(string Base64File, string FileName, string? Folder);
