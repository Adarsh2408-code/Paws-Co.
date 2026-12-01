using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Comments.Commands.UpdateComment;

public record UpdateCommentCommand : IRequest
{
    public int Id { get; init; }
    public required string Body { get; init; }
}

public class UpdateCommentCommandHandler : IRequestHandler<UpdateCommentCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public UpdateCommentCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(UpdateCommentCommand request, CancellationToken cancellationToken)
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

        if (entity.IsRemoved)
        {
            throw new Exception("Cannot update a removed comment.");
        }

        if (entity.UserId != _currentUser.Id)
        {
            throw new UnauthorizedAccessException();
        }

        entity.Body = request.Body.Trim();
        await _context.SaveChangesAsync(cancellationToken);
    }
}
