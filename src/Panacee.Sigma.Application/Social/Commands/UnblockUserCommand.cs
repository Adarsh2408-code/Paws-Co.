using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Social.Commands;

public record UnblockUserCommand(string BlockedUserId) : IRequest;

public class UnblockUserCommandHandler : IRequestHandler<UnblockUserCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UnblockUserCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(UnblockUserCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var other = request.BlockedUserId.Trim();
        var row = await _context.UserBlocks
            .FirstOrDefaultAsync(b => b.BlockerId == me && b.BlockedUserId == other, cancellationToken);

        if (row == null)
            return;

        _context.UserBlocks.Remove(row);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
