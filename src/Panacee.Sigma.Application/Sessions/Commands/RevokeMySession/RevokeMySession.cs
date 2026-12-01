using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Sessions.Commands.RevokeMySession;

public record RevokeMySessionCommand(Guid SessionId) : IRequest;

public class RevokeMySessionCommandHandler : IRequestHandler<RevokeMySessionCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public RevokeMySessionCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(RevokeMySessionCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var n = await _context.UserSessions
            .Where(s => s.Id == request.SessionId && s.UserId == _currentUser.Id)
            .ExecuteDeleteAsync(cancellationToken);

        if (n == 0)
        {
            throw new ApiException("Session not found.", "NOT_FOUND", 404);
        }
    }
}
