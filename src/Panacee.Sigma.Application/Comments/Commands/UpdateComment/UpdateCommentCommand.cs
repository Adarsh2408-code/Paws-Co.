using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Comments.Commands.UpdateComment;

public record UpdateCommentCommand(int Id, string Body) : IRequest;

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
        var entity = await _context.Comments.FindAsync(new object[] { request.Id }, cancellationToken);

        if (entity == null)
        {
            throw new NotFoundException(request.Id.ToString(), nameof(Comment));
        }

        if (entity.UserId != _currentUser.Id)
        {
            throw new UnauthorizedAccessException();
        }

        entity.Body = request.Body?.Trim() ?? string.Empty;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
