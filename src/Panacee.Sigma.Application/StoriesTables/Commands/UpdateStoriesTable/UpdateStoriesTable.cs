using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Commands.UpdateStoriesTable;

public record UpdateStoriesTableCommand : IRequest
{
    public int Id { get; init; }
    public string? ViewersId { get; init; }
    public int Replies { get; init; }
    public string? Reaction { get; init; }
    public DateTimeOffset Expiration { get; init; }
}

public class UpdateStoriesTableCommandHandler : IRequestHandler<UpdateStoriesTableCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public UpdateStoriesTableCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(UpdateStoriesTableCommand request, CancellationToken cancellationToken)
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

        entity.ViewersId = request.ViewersId;
        entity.Replies = request.Replies;
        entity.Reaction = request.Reaction;
        entity.Expiration = request.Expiration;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
