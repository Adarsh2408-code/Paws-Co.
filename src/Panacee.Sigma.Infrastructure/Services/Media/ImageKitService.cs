using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace Panacee.Sigma.Infrastructure.Services.Media;

public class ImageKitService : IImageKitService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<ImageKitService> _logger;
    private readonly string _privateKey;
    private readonly FileExtensionContentTypeProvider _contentTypeProvider;

    public ImageKitService(IConfiguration configuration, ILogger<ImageKitService> logger, IHttpClientFactory httpClientFactory)
    {
        _logger = logger;
        _privateKey = configuration["ImageKitSettings:PrivateKey"] ?? "";

        // Use IHttpClientFactory to avoid socket exhaustion
        _httpClient = httpClientFactory.CreateClient();
        _contentTypeProvider = new FileExtensionContentTypeProvider();
    }

    public async Task<string> UploadMediaAsync(byte[] fileBytes, string fileName, string folder = "uploads")
    {
        if (fileBytes == null || fileBytes.Length == 0)
            throw new ArgumentException("File content cannot be empty", nameof(fileBytes));

        try
        {
            using var content = new MultipartFormDataContent();

            // 1. DYNAMIC CONTENT TYPE RESOLUTION
            if (!_contentTypeProvider.TryGetContentType(fileName, out var contentType))
            {
                contentType = "application/octet-stream"; // Fallback for unknown types
            }

            var fileContent = new ByteArrayContent(fileBytes);
            fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse(contentType);

            content.Add(fileContent, "file", fileName);
            content.Add(new StringContent(fileName), "fileName");
            content.Add(new StringContent(folder), "folder");

            _logger.LogInformation("Uploading {FileName} as {ContentType} to folder {Folder}", fileName, contentType, folder);

            return await ExecuteUploadAsync(content);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Media upload failed for {FileName}", fileName);
            throw;
        }
    }

    public async Task<string> UploadMediaAsync(string base64File, string fileName, string folder = "uploads")
    {
        if (string.IsNullOrEmpty(base64File))
            throw new ArgumentNullException(nameof(base64File));

        using var content = new MultipartFormDataContent();
        content.Add(new StringContent(base64File), "file");
        content.Add(new StringContent(fileName), "fileName");
        content.Add(new StringContent(folder), "folder");

        return await ExecuteUploadAsync(content);
    }

    private async Task<string> ExecuteUploadAsync(MultipartFormDataContent content)
    {
        const string uploadUrl = "https://upload.imagekit.io/api/v1/files/upload";

        using var request = new HttpRequestMessage(HttpMethod.Post, uploadUrl);
        request.Content = content;

        var authString = Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_privateKey}:"));
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", authString);

        var response = await _httpClient.SendAsync(request);
        var responseBody = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError("ImageKit Error {StatusCode}: {Body}", response.StatusCode, responseBody);
            throw new Exception($"ImageKit Upload Failed: {response.StatusCode}");
        }

        // Using System.Text.Json for better performance
        using var doc = JsonDocument.Parse(responseBody);
        var url = doc.RootElement.GetProperty("url").GetString();

        return url ?? throw new Exception("Upload successful but URL was not returned.");
    }
}
