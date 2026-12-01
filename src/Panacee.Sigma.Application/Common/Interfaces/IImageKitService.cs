namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IImageKitService
{
    Task<string> UploadMediaAsync(byte[] fileBytes, string fileName, string folder = "uploads");
    Task<string> UploadMediaAsync(string base64File, string fileName, string folder = "uploads");
}
