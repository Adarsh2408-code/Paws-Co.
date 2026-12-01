using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Comments.Commands.SoftRemoveComment;

public record SoftRemoveCommentCommand(int Id) : IRequest;

public class SoftRemoveCommentCommandHandler : IRequestHandler<SoftRemoveCommentCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public SoftRemoveCommentCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(SoftRemoveCommentCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var entity = await _context.Comments.FindAsync(new object[] { request.Id }, cancellationToken);
        if (entity == null)
        {
            throw new NotFoundException(request.Id.ToString(), nameof(Comment));
        }

        if (entity.UserId != _currentUser.Id)
        {
            throw new UnauthorizedAccessException();
        }

        entity.IsRemoved = true;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
