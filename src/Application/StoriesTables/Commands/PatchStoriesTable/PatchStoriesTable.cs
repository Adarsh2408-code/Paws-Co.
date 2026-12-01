using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Commands.PatchStoriesTable;

public record PatchStoriesTableCommand : IRequest
{
    public int Id { get; init; }
    public string? ViewersId { get; init; }
    public int? Replies { get; init; }
    public string? Reaction { get; init; }
    public DateTimeOffset? Expiration { get; init; }
}

public class PatchStoriesTableCommandHandler : IRequestHandler<PatchStoriesTableCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public PatchStoriesTableCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(PatchStoriesTableCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var entity = await _context.StoriesTables
            .Include(s => s.Post)
            .FirstOrDefaultAsync(s => s.Id == request.Id, cancellationToken);

        if (entity == null)
        {
            throw new NotFoundException(request.Id.ToString(), nameof(StoriesTable));
        }

        if (entity.Post.UserId != _currentUser.Id)
        {
            throw new UnauthorizedAccessException();
        }

        if (request.ViewersId is not null)
        {
            entity.ViewersId = request.ViewersId;
        }

        if (request.Replies.HasValue)
        {
            entity.Replies = request.Replies.Value;
        }

        if (request.Reaction is not null)
        {
            entity.Reaction = request.Reaction;
        }

        if (request.Expiration.HasValue)
        {
            entity.Expiration = request.Expiration.Value;
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}
