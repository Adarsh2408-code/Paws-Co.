using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Social.Commands;

public record UnmuteUserCommand(string MutedUserId) : IRequest;

public class UnmuteUserCommandHandler : IRequestHandler<UnmuteUserCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UnmuteUserCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(UnmuteUserCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var other = request.MutedUserId.Trim();
        var row = await _context.UserMutes
            .FirstOrDefaultAsync(m => m.MuterId == me && m.MutedUserId == other, cancellationToken);

        if (row == null)
            return;

        _context.UserMutes.Remove(row);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
