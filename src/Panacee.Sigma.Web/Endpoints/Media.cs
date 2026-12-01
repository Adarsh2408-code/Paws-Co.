using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class Media : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(Upload, "upload").DisableAntiforgery();
        groupBuilder.MapPost(UploadBase64, "upload-base64");
    }

    [EndpointName(nameof(Upload))]
    [EndpointSummary("Upload Media File")]
    [RequestSizeLimit(100_000_000)]
    [EndpointDescription("Uploads an image or video file to ImageKit.")]
    public async Task<IResult> Upload(IImageKitService imageKitService, IFormFile file, [FromQuery] string? folder, ILogger<Media> logger)
    {
        if (file == null || file.Length == 0)
            return TypedResults.BadRequest("No file uploaded.");

        try
        {
            logger.LogInformation("Received multipart upload request for {FileName}, size: {Size} bytes", file.FileName, file.Length);
            using var ms = new MemoryStream();
            await file.CopyToAsync(ms);
            var fileBytes = ms.ToArray();

            var url = await imageKitService.UploadMediaAsync(fileBytes, file.FileName, folder ?? "uploads");
            logger.LogInformation("Multipart upload success: {Url}", url);
            return TypedResults.Ok(new { Url = url });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in Upload endpoint for {FileName}", file.FileName);
            return TypedResults.Problem(detail: ex.Message, title: "Image Upload Failed");
        }
    }

    [EndpointName(nameof(UploadBase64))]
    [EndpointSummary("Upload Base64 Media")]
    [EndpointDescription("Uploads a base64 encoded image to ImageKit.")]
    public async Task<IResult> UploadBase64(IImageKitService imageKitService, [FromBody] UploadBase64Request request, ILogger<Media> logger)
    {
        if (string.IsNullOrEmpty(request.Base64File))
            return TypedResults.BadRequest("No file data provided.");

        try
        {
            logger.LogInformation("Received base64 upload request for {FileName}", request.FileName);
            var url = await imageKitService.UploadMediaAsync(request.Base64File, request.FileName, request.Folder ?? "uploads");
            return TypedResults.Ok(new { Url = url });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error in UploadBase64 endpoint for {FileName}", request.FileName);
            return TypedResults.Problem(detail: ex.Message, title: "Image Upload Failed");
        }
    }
}

public record UploadBase64Request(string Base64File, string FileName, string? Folder);
