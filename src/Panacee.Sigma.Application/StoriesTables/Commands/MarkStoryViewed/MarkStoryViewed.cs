using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Commands.MarkStoryViewed;

public record MarkStoryViewedCommand(int StoryId) : IRequest;

public class MarkStoryViewedCommandHandler : IRequestHandler<MarkStoryViewedCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public MarkStoryViewedCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(MarkStoryViewedCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var story = await _context.StoriesTables
            .Include(s => s.Post)
            .FirstOrDefaultAsync(s => s.Id == request.StoryId, cancellationToken);

        if (story == null)
        {
            throw new NotFoundException(request.StoryId.ToString(), nameof(StoriesTable));
        }

        if (story.Expiration <= DateTimeOffset.UtcNow)
        {
            throw new NotFoundException(request.StoryId.ToString(), nameof(StoriesTable));
        }

        // Do not count self-views.
        if (story.Post.UserId == _currentUser.Id)
        {
            return;
        }

        var viewers = StoriesTableJson.ParseViewerIds(story.ViewersId);
        if (!viewers.Contains(_currentUser.Id))
        {
            viewers.Add(_currentUser.Id);
            story.ViewersId = StoriesTableJson.SerializeViewerIds(viewers);
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
