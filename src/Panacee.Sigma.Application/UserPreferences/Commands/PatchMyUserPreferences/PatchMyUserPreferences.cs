using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserPreferences.Commands.PatchMyUserPreferences;

public record PatchMyUserPreferencesCommand(
    bool? DarkMode = null,
    bool? ActivityStatusVisible = null,
    bool? PushNotificationsEnabled = null,
    bool? EmailNotificationsEnabled = null,
    bool? MessageNotificationsEnabled = null,
    string? Language = null,
    string? TimeZoneId = null,
    string? Theme = null) : IRequest<UserPreferencesDto>;

public class PatchMyUserPreferencesCommandHandler : IRequestHandler<PatchMyUserPreferencesCommand, UserPreferencesDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public PatchMyUserPreferencesCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<UserPreferencesDto> Handle(PatchMyUserPreferencesCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        var entity = await _context.UserPreferences
            .FirstOrDefaultAsync(p => p.UserId == _currentUser.Id, cancellationToken);

        if (entity is null)
        {
            entity = new UserPreference
            {
                UserId = _currentUser.Id,
                DarkMode = false,
                ActivityStatusVisible = true,
                PushNotificationsEnabled = true,
                EmailNotificationsEnabled = false,
                MessageNotificationsEnabled = true,
            };
            _context.UserPreferences.Add(entity);
        }

        if (request.DarkMode.HasValue) entity.DarkMode = request.DarkMode.Value;
        if (request.ActivityStatusVisible.HasValue) entity.ActivityStatusVisible = request.ActivityStatusVisible.Value;
        if (request.PushNotificationsEnabled.HasValue) entity.PushNotificationsEnabled = request.PushNotificationsEnabled.Value;
        if (request.EmailNotificationsEnabled.HasValue) entity.EmailNotificationsEnabled = request.EmailNotificationsEnabled.Value;
        if (request.MessageNotificationsEnabled.HasValue) entity.MessageNotificationsEnabled = request.MessageNotificationsEnabled.Value;
        if (request.Language is not null) entity.Language = string.IsNullOrWhiteSpace(request.Language) ? null : request.Language.Trim();
        if (request.TimeZoneId is not null) entity.TimeZoneId = string.IsNullOrWhiteSpace(request.TimeZoneId) ? null : request.TimeZoneId.Trim();
        if (request.Theme is not null) entity.Theme = string.IsNullOrWhiteSpace(request.Theme) ? null : request.Theme.Trim();

        await _context.SaveChangesAsync(cancellationToken);

        return new UserPreferencesDto(
            entity.DarkMode,
            entity.ActivityStatusVisible,
            entity.PushNotificationsEnabled,
            entity.EmailNotificationsEnabled,
            entity.MessageNotificationsEnabled,
            entity.Language,
            entity.TimeZoneId,
            entity.Theme);
    }
}
