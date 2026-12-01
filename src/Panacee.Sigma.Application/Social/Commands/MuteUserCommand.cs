using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Social.Commands;

public record MuteUserCommand(string MutedUserId) : IRequest;

public class MuteUserCommandHandler : IRequestHandler<MuteUserCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public MuteUserCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(MuteUserCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var other = request.MutedUserId.Trim();
        if (me == other)
            throw new InvalidOperationException("You cannot mute yourself.");

        var exists = await _context.UserMutes.AnyAsync(m => m.MuterId == me && m.MutedUserId == other, cancellationToken);
        if (exists)
            return;

        _context.UserMutes.Add(new UserMute
        {
            MuterId = me,
            MutedUserId = other,
            CreatedUtc = DateTime.UtcNow
        });
        await _context.SaveChangesAsync(cancellationToken);
    }
}
