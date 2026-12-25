using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Media;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class SellerProductMediaEndpoints : EndpointGroupBase
{
    public override string GroupName => "seller/products";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapPost(UploadProductMedia, "{productId:int}/media").DisableAntiforgery();
        groupBuilder.MapGet(GetMediaStatus, "{productId:int}/media/{mediaId:int}/status");
    }

    [EndpointName(nameof(UploadProductMedia))]
    [EndpointSummary("Upload Product Media")]
    [RequestSizeLimit(MediaUploadValidator.MaxVideoBytes + 1_048_576)]
    [EndpointDescription("Validates and streams an image (max 10 MB) or video (max 100 MB) to S3/R2, creates a Pending ProductMedia row, and queues async processing.")]
    public async Task<IResult> UploadProductMedia(
        int productId,
        IFormFile? file,
        [FromQuery] int? variantId,
        IApplicationDbContext context,
        IUser currentUser,
        IAwsMediaService awsMediaService,
        IMediaPublisher mediaPublisher,
        IConfiguration configuration,
        ILogger<SellerProductMediaEndpoints> logger,
        CancellationToken cancellationToken)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, cancellationToken);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == productId, cancellationToken);

        if (product is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Product Not Found",
                detail: "The specified product does not exist.");
        }

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        if (variantId.HasValue)
        {
            var variantExists = await context.ProductVariants
                .AsNoTracking()
                .AnyAsync(v => v.Id == variantId.Value && v.ProductId == productId, cancellationToken);

            if (!variantExists)
            {
                return TypedResults.Problem(
                    statusCode: StatusCodes.Status400BadRequest,
                    title: "Invalid Variant",
                    detail: "The specified variant does not belong to this product.");
            }
        }

        if (file is null || file.Length == 0)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Invalid Upload",
                detail: "No file uploaded.");
        }

        await using var rawStream = file.OpenReadStream();
        var validation = await MediaUploadValidator.ValidateAsync(
            rawStream,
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
        var objectKey = MediaUploadValidator.GenerateRawObjectKey(productId, validated.Extension);

        var maxSortOrder = await context.ProductMedias
            .Where(m => m.ProductId == productId)
            .Select(m => (int?)m.SortOrder)
            .MaxAsync(cancellationToken) ?? -1;

        var media = new ProductMedia
        {
            ProductId = productId,
            VariantId = variantId,
            StorageKey = objectKey,
            OriginalUrl = string.Empty,
            MediaType = validated.MediaType,
            ProcessingStatus = MediaProcessingStatus.Pending,
            SortOrder = maxSortOrder + 1
        };

        context.ProductMedias.Add(media);
        await context.SaveChangesAsync(cancellationToken);

        AwsMediaUploadResult uploadResult;
        try
        {
            logger.LogInformation(
                "Uploading product media. MediaId={MediaId}, ProductId={ProductId}, Key={Key}, Size={Size}",
                media.Id,
                productId,
                objectKey,
                file.Length);

            uploadResult = await awsMediaService.UploadStreamAsync(
                validated.UploadStream,
                objectKey,
                validated.ContentType,
                cancellationToken);

            media.OriginalUrl = uploadResult.Url;
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Storage upload failed. MediaId={MediaId}, ProductId={ProductId}", media.Id, productId);
            media.ProcessingStatus = MediaProcessingStatus.Failed;
            media.FailureReason = "Storage upload failed.";
            await context.SaveChangesAsync(cancellationToken);

            return TypedResults.Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: "Media Upload Failed",
                detail: "An unexpected error occurred while uploading the media file.");
        }

        try
        {
            var callbackBaseUrl = configuration["MediaWorker:CallbackBaseUrl"]?.TrimEnd('/');
            string? callbackUrl = string.IsNullOrWhiteSpace(callbackBaseUrl)
                ? null
                : $"{callbackBaseUrl}/api/internal/media/{media.Id}/complete";

            var job = new MediaProcessJobMessage(
                MediaId: media.Id,
                ProductId: productId,
                Type: validated.MediaType == ProductMediaType.Video ? "video" : "image",
                StorageKey: uploadResult.Key,
                SourceUrl: uploadResult.Url,
                ContentType: validated.ContentType,
                CallbackUrl: callbackUrl,
                TimestampUtc: DateTimeOffset.UtcNow);

            await mediaPublisher.PublishAsync(job, MediaQueueConstants.ProcessQueue);

            logger.LogInformation(
                "Queued product media job. MediaId={MediaId}, ProductId={ProductId}, Queue={Queue}",
                media.Id,
                productId,
                MediaQueueConstants.ProcessQueue);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to publish media job. MediaId={MediaId}, ProductId={ProductId}", media.Id, productId);
            media.ProcessingStatus = MediaProcessingStatus.Failed;
            media.FailureReason = "Failed to enqueue media processing job.";
            await context.SaveChangesAsync(cancellationToken);

            return TypedResults.Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: "Media Queuing Failed",
                detail: "The media file could not be queued for processing.");
        }

        var statusLocation = $"/api/seller/products/{productId}/media/{media.Id}/status";
        return TypedResults.Accepted(
            statusLocation,
            new MediaUploadAcceptedResponse(
                media.Id,
                media.ProductId,
                media.ProcessingStatus.ToString(),
                media.StorageKey,
                media.MediaType.ToString()));
    }

    [EndpointName(nameof(GetMediaStatus))]
    [EndpointSummary("Get Product Media Processing Status")]
    [EndpointDescription("Returns processing status and generated CDN URLs for a product media record.")]
    public async Task<IResult> GetMediaStatus(
        int productId,
        int mediaId,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken cancellationToken)
    {
        var seller = await GetApprovedSellerAsync(context, currentUser.Id, cancellationToken);
        if (seller is null)
            return TypedResults.Forbid();

        var product = await context.Products
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == productId, cancellationToken);

        if (product is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Product Not Found",
                detail: "The specified product does not exist.");
        }

        if (product.SellerProfileId != seller.Id)
            return TypedResults.Forbid();

        var media = await context.ProductMedias
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.Id == mediaId && m.ProductId == productId, cancellationToken);

        if (media is null)
        {
            return TypedResults.Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Media Not Found",
                detail: "The specified media item does not exist.");
        }

        return TypedResults.Ok(new MediaStatusResponse(
            media.Id,
            media.ProductId,
            media.MediaType.ToString(),
            media.ProcessingStatus.ToString(),
            media.StorageKey,
            media.OriginalUrl,
            media.ThumbUrl,
            media.CardUrl,
            media.FullUrl,
            media.VideoUrl,
            media.FailureReason));
    }

    private static async Task<SellerProfile?> GetApprovedSellerAsync(
        IApplicationDbContext context,
        string? userId,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(userId))
            return null;

        return await context.SellerProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(
                s => s.UserId == userId && s.KycStatus == KycStatus.Approved,
                cancellationToken);
    }
}

public sealed record MediaUploadAcceptedResponse(
    int MediaId,
    int ProductId,
    string ProcessingStatus,
    string StorageKey,
    string MediaType);

public sealed record MediaStatusResponse(
    int MediaId,
    int ProductId,
    string MediaType,
    string ProcessingStatus,
    string StorageKey,
    string OriginalUrl,
    string? ThumbUrl,
    string? CardUrl,
    string? FullUrl,
    string? VideoUrl,
    string? FailureReason);
