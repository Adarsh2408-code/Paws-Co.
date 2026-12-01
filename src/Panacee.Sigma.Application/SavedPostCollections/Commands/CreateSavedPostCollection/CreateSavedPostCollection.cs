using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;

namespace Panacee.Sigma.Application.SavedPostCollections.Commands.CreateSavedPostCollection;

public record CreateSavedPostCollectionCommand : IRequest<int>
{
    public int SavedPostId { get; init; }
    public string? CollectionName { get; init; }
}

public class CreateSavedPostCollectionCommandHandler : IRequestHandler<CreateSavedPostCollectionCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public CreateSavedPostCollectionCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<int> Handle(CreateSavedPostCollectionCommand request, CancellationToken cancellationToken)
    {
        var entity = new SavedPostCollection
        {
            UserId = _user.Id ?? throw new UnauthorizedAccessException(),
            SavedPostId = request.SavedPostId,
            CollectionName = request.CollectionName ?? "General"
        };

        _context.SavedPostCollections.Add(entity);

        await _context.SaveChangesAsync(cancellationToken);

        return entity.Id;
    }
}
