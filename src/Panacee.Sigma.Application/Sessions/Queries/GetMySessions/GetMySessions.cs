using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Sessions;

namespace Panacee.Sigma.Application.Sessions.Queries.GetMySessions;

public record GetMySessionsQuery : IRequest<IReadOnlyList<UserSessionDto>>;

public class GetMySessionsQueryHandler : IRequestHandler<GetMySessionsQuery, IReadOnlyList<UserSessionDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetMySessionsQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<UserSessionDto>> Handle(GetMySessionsQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        return await _context.UserSessions
            .AsNoTracking()
            .Where(s => s.UserId == _currentUser.Id)
            .OrderByDescending(s => s.LastSeenUtc)
            .Select(s => new UserSessionDto(
                s.Id,
                s.ClientDeviceId,
                s.DeviceLabel,
                s.IpAddress,
                s.CreatedUtc,
                s.LastSeenUtc))
            .ToListAsync(cancellationToken);
    }
}
