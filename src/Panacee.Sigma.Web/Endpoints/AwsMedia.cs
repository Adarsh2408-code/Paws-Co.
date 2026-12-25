using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Media;

namespace Panacee.Sigma.Web.Endpoints;

public class AwsMedia : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapPost(AwsUpload, "upload").DisableAntiforgery();
        groupBuilder.MapGet(AwsGetMedia, "get/{*key}");
    }

    [EndpointName(nameof(AwsUpload))]
    [EndpointSummary("Upload Media File To S3-Compatible Storage")]
    [RequestSizeLimit(MediaUploadValidator.MaxVideoBytes + 1_048_576)]
    [EndpointDescription("Validates and streams an image (max 10 MB) or video (max 100 MB) to S3/R2 storage.")]
    public async Task<IResult> AwsUpload(
        IAwsMediaService awsMediaService,
        IFormFile? file,
        ILogger<AwsMedia> logger,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Upload",
                detail: "No file uploaded.");
        }

        try
        {
            await using var stream = file.OpenReadStream();
            var validation = await MediaUploadValidator.ValidateAsync(
                stream,
                file.ContentType,
                file.Length,
                cancellationToken);

            if (!validation.IsValid)
            {
                return TypedResults.Problem(
                    statusCode: validation.Error!.StatusCode,
                    title: "Invalid Media File",
                    detail: validation.Error.Message);
            }

            var validated = validation.File!;
            var objectKey = $"raw/general/{Guid.NewGuid():N}.{validated.Extension}";

            logger.LogInformation(
                "Starting streaming media upload. Key={Key}, ContentType={ContentType}, Size={Size} bytes",
                objectKey,
                validated.ContentType,
                file.Length);

            var result = await awsMediaService.UploadStreamAsync(
                validated.UploadStream,
                objectKey,
                validated.ContentType,
                cancellationToken);

            logger.LogInformation("Completed streaming media upload. Key={Key}", result.Key);
            return TypedResults.Ok(new { result.Url, result.Key });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in media upload endpoint");
            return TypedResults.Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: "Media Upload Failed",
                detail: "An unexpected error occurred while uploading the media file.");
        }
    }

    [EndpointName(nameof(AwsGetMedia))]
    [EndpointSummary("Get Media From S3-Compatible Storage")]
    [EndpointDescription("Streams media from S3/R2 storage by object key.")]
    public async Task<Results<FileStreamHttpResult, NotFound<ProblemDetails>, BadRequest<ProblemDetails>, ProblemHttpResult>> AwsGetMedia(
        IAwsMediaService awsMediaService,
        [FromRoute] string key,
        ILogger<AwsMedia> logger,
        [FromQuery] bool download = false)
    {
        if (string.IsNullOrWhiteSpace(key) || key.Contains("..", StringComparison.Ordinal))
        {
            return TypedResults.BadRequest(new ProblemDetails
            {
                Status = StatusCodes.Status400BadRequest,
                Title = "Invalid Key",
                Detail = "A valid object key is required."
            });
        }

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
            return TypedResults.NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "Not Found",
                Detail = "Media not found."
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error retrieving media object for key {Key}", key);
            return TypedResults.Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: "Media Retrieval Failed",
                detail: "An unexpected error occurred while retrieving the media file.");
        }
    }
}
