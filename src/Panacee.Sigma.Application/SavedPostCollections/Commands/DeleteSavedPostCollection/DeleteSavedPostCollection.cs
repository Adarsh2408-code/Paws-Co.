using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.SavedPostCollections.Commands.DeleteSavedPostCollection;

public record DeleteSavedPostCollectionCommand(int Id) : IRequest;

public class DeleteSavedPostCollectionCommandHandler : IRequestHandler<DeleteSavedPostCollectionCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public DeleteSavedPostCollectionCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(DeleteSavedPostCollectionCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.SavedPostCollections
            .Where(l => l.Id == request.Id && l.UserId == _user.Id)
            .SingleOrDefaultAsync(cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        _context.SavedPostCollections.Remove(entity);

        await _context.SaveChangesAsync(cancellationToken);
    }
}
