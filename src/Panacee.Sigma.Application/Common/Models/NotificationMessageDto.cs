namespace Panacee.Sigma.Application.Common.Models;

public class NotificationMessageDto
{
    public string Message { get; set; } = string.Empty;
    public string? Url { get; set; }
    public string SenderId { get; set; } = string.Empty;
    public string ReceiverId { get; set; } = string.Empty;
}
