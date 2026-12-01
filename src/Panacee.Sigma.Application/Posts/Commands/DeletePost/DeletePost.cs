using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.Posts.Commands.DeletePost;

public record DeletePostCommand(int Id) : IRequest;

public class DeletePostCommandHandler : IRequestHandler<DeletePostCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public DeletePostCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(DeletePostCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.Posts.FindAsync(new object[] { request.Id }, cancellationToken);

        if (entity == null)
        {
            throw new NotFoundException(nameof(Posts), request.Id.ToString());
        }

        if (entity.UserId != _currentUser.Id)
        {
            throw new ForbiddenAccessException();
        }

        _context.Posts.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
