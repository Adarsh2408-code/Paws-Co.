using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Sessions.Commands.RegisterOrTouchSession;

public record RegisterOrTouchSessionCommand(string? ClientDeviceId, string? DeviceLabel, string? IpAddress)
    : IRequest<SessionRegistrationDto>;

public class RegisterOrTouchSessionCommandHandler : IRequestHandler<RegisterOrTouchSessionCommand, SessionRegistrationDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public RegisterOrTouchSessionCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<SessionRegistrationDto> Handle(RegisterOrTouchSessionCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var userId = _currentUser.Id;
        var now = DateTimeOffset.UtcNow;
        var deviceId = string.IsNullOrWhiteSpace(request.ClientDeviceId) ? null : request.ClientDeviceId.Trim();
        var label = string.IsNullOrWhiteSpace(request.DeviceLabel) ? null : request.DeviceLabel.Trim();

        if (deviceId is not null)
        {
            var existing = await _context.UserSessions
                .FirstOrDefaultAsync(s => s.UserId == userId && s.ClientDeviceId == deviceId, cancellationToken);
            if (existing is not null)
            {
                existing.LastSeenUtc = now;
                if (label is not null)
                {
                    existing.DeviceLabel = label;
                }

                if (request.IpAddress is not null)
                {
                    existing.IpAddress = request.IpAddress;
                }

                await _context.SaveChangesAsync(cancellationToken);
                return new SessionRegistrationDto(existing.Id, existing.LastSeenUtc);
            }
        }

        var session = new UserSession
        {
            Id = Guid.NewGuid(),
            UserId = userId,
            ClientDeviceId = deviceId,
            DeviceLabel = label,
            IpAddress = request.IpAddress,
            CreatedUtc = now,
            LastSeenUtc = now,
        };

        _context.UserSessions.Add(session);
        await _context.SaveChangesAsync(cancellationToken);

        return new SessionRegistrationDto(session.Id, session.LastSeenUtc);
    }
}
