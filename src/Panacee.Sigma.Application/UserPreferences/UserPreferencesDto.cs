namespace Panacee.Sigma.Application.UserPreferences;

public record UserPreferencesDto(
    bool DarkMode,
    bool ActivityStatusVisible,
    bool PushNotificationsEnabled,
    bool EmailNotificationsEnabled,
    bool MessageNotificationsEnabled,
    string? Language,
    string? TimeZoneId,
    string? Theme);
