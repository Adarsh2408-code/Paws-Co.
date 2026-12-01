using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.SavedPostCollections.Commands.UpdateSavedPostCollection;

public record UpdateSavedPostCollectionCommand : IRequest
{
    public int Id { get; init; }
    public string? CollectionName { get; init; }
}

public class UpdateSavedPostCollectionCommandHandler : IRequestHandler<UpdateSavedPostCollectionCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UpdateSavedPostCollectionCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(UpdateSavedPostCollectionCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.SavedPostCollections
            .Where(l => l.Id == request.Id && l.UserId == _user.Id)
            .SingleOrDefaultAsync(cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        entity.CollectionName = request.CollectionName ?? "General";

        await _context.SaveChangesAsync(cancellationToken);
    }
}
