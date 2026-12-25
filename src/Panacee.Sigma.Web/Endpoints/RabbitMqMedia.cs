using Microsoft.AspNetCore.Mvc;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Media;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class RabbitMqMedia : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapPost(ProcessMedia, "process").DisableAntiforgery();
    }

    [EndpointName(nameof(ProcessMedia))]
    [EndpointSummary("Upload and Queue Media for Processing")]
    [RequestSizeLimit(MediaUploadValidator.MaxVideoBytes + 1_048_576)]
    [EndpointDescription("Validates and streams a media file to S3/R2 and publishes a durable processing job to media.process.")]
    public async Task<IResult> ProcessMedia(
        IAwsMediaService awsMediaService,
        IMediaPublisher publisher,
        IFormFile? file,
        IUser user,
        ILogger<RabbitMqMedia> logger,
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

            var uploadResult = await awsMediaService.UploadStreamAsync(
                validated.UploadStream,
                objectKey,
                validated.ContentType,
                cancellationToken);

            var job = new
            {
                type = validated.MediaType == ProductMediaType.Video ? "video" : "image",
                storageKey = uploadResult.Key,
                filePath = uploadResult.Key,
                sourceUrl = uploadResult.Url,
                s3Url = uploadResult.Url,
                userId = user.Id,
                contentType = validated.ContentType,
                timestampUtc = DateTimeOffset.UtcNow
            };

            await publisher.PublishAsync(job, MediaQueueConstants.ProcessQueue);

            logger.LogInformation("Queued media job on {Queue}. Key={Key}", MediaQueueConstants.ProcessQueue, uploadResult.Key);

            return TypedResults.Accepted(
                (string?)null,
                new
                {
                    Message = "File uploaded and task queued",
                    S3Key = uploadResult.Key,
                    Queue = MediaQueueConstants.ProcessQueue
                });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in RabbitMqMedia.ProcessMedia");
            return TypedResults.Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: "Media Processing Pipeline Failed",
                detail: "An unexpected error occurred while queuing the media file.");
        }
    }
}
