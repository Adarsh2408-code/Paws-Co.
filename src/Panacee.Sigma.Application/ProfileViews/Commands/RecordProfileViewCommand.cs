using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Social;
using Panacee.Sigma.Domain.Entities;
using MediatR;

namespace Panacee.Sigma.Application.ProfileViews.Commands;

public record RecordProfileViewCommand(string ProfileUserId) : IRequest;

public class RecordProfileViewCommandHandler : IRequestHandler<RecordProfileViewCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public RecordProfileViewCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(RecordProfileViewCommand request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            return;

        var profileId = request.ProfileUserId.Trim();
        if (me == profileId)
            return;

        if (await SocialGraph.IsEitherBlockedAsync(_context, me, profileId, cancellationToken))
            return;

        _context.ProfileViews.Add(new ProfileView
        {
            ViewerId = me,
            ProfileUserId = profileId,
            ViewedUtc = DateTime.UtcNow
        });

        await _context.SaveChangesAsync(cancellationToken);
    }
}
