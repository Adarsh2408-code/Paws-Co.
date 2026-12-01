namespace Panacee.Sigma.Domain.Entities;

public class UserPreference : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public bool DarkMode { get; set; }

    public bool ActivityStatusVisible { get; set; } = true;

    public bool PushNotificationsEnabled { get; set; } = true;

    public bool EmailNotificationsEnabled { get; set; }

    public bool MessageNotificationsEnabled { get; set; } = true;

    public string? Language { get; set; }

    public string? TimeZoneId { get; set; }

    public string? Theme { get; set; }
}
