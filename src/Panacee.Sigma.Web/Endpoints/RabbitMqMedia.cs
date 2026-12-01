using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Panacee.Sigma.Web.Infrastructure;

namespace Panacee.Sigma.Web.Endpoints;

public class RabbitMqMedia : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(ProcessMedia, "process").DisableAntiforgery();
        groupBuilder.MapPost(FetchRemoteMedia, "fetch-remote");
    }

    [EndpointName(nameof(ProcessMedia))]
    [EndpointSummary("Upload and Queue Media for Processing")]
    [EndpointDescription("Uploads a file to S3 and publishes a processing task to RabbitMQ.")]
    public async Task<IResult> ProcessMedia(
        IAwsMediaService awsMediaService,
        IMediaPublisher publisher,
        IFormFile? file,
        [FromQuery] string? folder,
        IUser user,
        ILogger<RabbitMqMedia> logger)
    {
        if (file is null || file.Length == 0)
            return TypedResults.BadRequest("No file uploaded.");

        try
        {
            logger.LogInformation("Processing RabbitMQ media upload for {FileName}", file.FileName);

            // 1. Upload to S3
            await using var stream = file.OpenReadStream();
            var uploadResult = await awsMediaService.UploadMediaAsync(stream, file.FileName, folder ?? "raw-uploads");

            // 2. Prepare Job Payload
            var job = new
            {
                type = file.ContentType.StartsWith("video/") ? "video" : "image",
                filePath = uploadResult.Key,
                s3Url = uploadResult.Url,
                userId = user.Id,
                originalName = file.FileName,
                timestamp = DateTime.UtcNow,
                contentType = file.ContentType
            };

            // 3. Publish to RabbitMQ
            // Strategy: Different queues for videos and images as recommended
            var routingKey = job.type == "video" ? "media_video_tasks" : "media_image_tasks";
            await publisher.PublishAsync(job, routingKey);

            logger.LogInformation("Job successfully published to {Queue} for {FileName}", routingKey, file.FileName);

            return TypedResults.Ok(new 
            { 
                Message = "File uploaded and task queued", 
                S3Key = uploadResult.Key,
                Queue = routingKey,
                Job = job 
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in RabbitMqMedia.ProcessMedia for {FileName}", file.FileName);
            return TypedResults.Problem(detail: ex.Message, title: "Media Processing Pipeline Failed");
        }
    }

    [EndpointName(nameof(FetchRemoteMedia))]
    [EndpointSummary("Queue a Remote URL for Fetching")]
    [EndpointDescription("Publishes a task for a worker to download media from a URL and process it.")]
    public async Task<IResult> FetchRemoteMedia(
        IMediaPublisher publisher,
        [FromBody] FetchMediaRequest request,
        IUser user,
        ILogger<RabbitMqMedia> logger)
    {
        if (string.IsNullOrWhiteSpace(request.Url))
            return TypedResults.BadRequest("URL is required.");

        try
        {
            var job = new
            {
                type = request.Type ?? "video",
                sourceUrl = request.Url,
                userId = user.Id,
                action = "fetch_and_process",
                timestamp = DateTime.UtcNow
            };

            var routingKey = job.type == "video" ? "media_video_tasks" : "media_image_tasks";
            await publisher.PublishAsync(job, routingKey);

            return TypedResults.Ok(new 
            { 
                Message = "Fetch task queued successfully", 
                Queue = routingKey,
                Job = job 
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in RabbitMqMedia.FetchRemoteMedia for {Url}", request.Url);
            return TypedResults.Problem(detail: ex.Message, title: "Fetch Queueing Failed");
        }
    }
}

public record FetchMediaRequest(string Url, string? Type);
