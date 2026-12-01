using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Commands.DeleteStoriesTable;

public record DeleteStoriesTableCommand(int Id) : IRequest;

public class DeleteStoriesTableCommandHandler : IRequestHandler<DeleteStoriesTableCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public DeleteStoriesTableCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(DeleteStoriesTableCommand request, CancellationToken cancellationToken)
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

        _context.StoriesTables.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
