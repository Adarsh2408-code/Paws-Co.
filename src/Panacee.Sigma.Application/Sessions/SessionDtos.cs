namespace Panacee.Sigma.Application.Sessions;

public record SessionRegistrationDto(Guid SessionId, DateTimeOffset LastSeenUtc);

public record UserSessionDto(
    Guid Id,
    string? ClientDeviceId,
    string? DeviceLabel,
    string? IpAddress,
    DateTimeOffset CreatedUtc,
    DateTimeOffset LastSeenUtc);
