using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Commands;

public record RejectFollowRequestCommand(int RequestId) : IRequest;

public class RejectFollowRequestCommandHandler : IRequestHandler<RejectFollowRequestCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public RejectFollowRequestCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(RejectFollowRequestCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
        {
            throw new UnauthorizedAccessException();
        }

        var row = await _context.FollowRequests
            .FirstOrDefaultAsync(r => r.Id == request.RequestId, cancellationToken)
            ?? throw new InvalidOperationException("Request not found.");

        if (row.TargetUserId != me)
        {
            throw new UnauthorizedAccessException();
        }

        _context.FollowRequests.Remove(row);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
