using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserPreferences.Queries.GetMyUserPreferences;

public record GetMyUserPreferencesQuery : IRequest<UserPreferencesDto>;

public class GetMyUserPreferencesQueryHandler : IRequestHandler<GetMyUserPreferencesQuery, UserPreferencesDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetMyUserPreferencesQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<UserPreferencesDto> Handle(GetMyUserPreferencesQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        var row = await _context.UserPreferences
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.UserId == _currentUser.Id, cancellationToken);

        if (row is null)
        {
            return new UserPreferencesDto(
                DarkMode: false,
                ActivityStatusVisible: true,
                PushNotificationsEnabled: true,
                EmailNotificationsEnabled: false,
                MessageNotificationsEnabled: true,
                Language: null,
                TimeZoneId: null,
                Theme: null);
        }

        return new UserPreferencesDto(
            row.DarkMode,
            row.ActivityStatusVisible,
            row.PushNotificationsEnabled,
            row.EmailNotificationsEnabled,
            row.MessageNotificationsEnabled,
            row.Language,
            row.TimeZoneId,
            row.Theme);
    }
}
