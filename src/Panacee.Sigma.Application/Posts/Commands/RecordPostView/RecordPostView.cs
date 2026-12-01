using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Posts.Commands.RecordPostView;

public record RecordPostViewCommand(int PostId) : IRequest;

public class RecordPostViewCommandHandler : IRequestHandler<RecordPostViewCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public RecordPostViewCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(RecordPostViewCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            return;
        }

        var post = await _context.Posts.FindAsync(new object[] { request.PostId }, cancellationToken);
        if (post == null)
        {
            return;
        }

        if (post.UserId == _currentUser.Id)
        {
            return;
        }

        var exists = await _context.PostViews
            .AnyAsync(
                x => x.PostId == request.PostId && x.ViewerUserId == _currentUser.Id,
                cancellationToken);

        if (exists)
        {
            return;
        }

        var now = DateTimeOffset.UtcNow;
        _context.PostViews.Add(
            new PostView
            {
                PostId = request.PostId,
                ViewerUserId = _currentUser.Id,
                FirstViewedUtc = now,
                Created = now,
                LastModified = now,
            });

        post.ViewCount += 1;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
