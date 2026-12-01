using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Comments.Commands.ToggleCommentLike;

public record ToggleCommentLikeCommand(int CommentId) : IRequest<CommentLikeStateDto>;

public class ToggleCommentLikeCommandHandler : IRequestHandler<ToggleCommentLikeCommand, CommentLikeStateDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public ToggleCommentLikeCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<CommentLikeStateDto> Handle(ToggleCommentLikeCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var comment = await _context.Comments
            .FirstOrDefaultAsync(c => c.Id == request.CommentId, cancellationToken);

        if (comment == null)
        {
            throw new NotFoundException(request.CommentId.ToString(), nameof(Comment));
        }

        if (comment.IsRemoved)
        {
            throw new InvalidOperationException("Cannot like a removed comment.");
        }

        var existing = await _context.CommentLikes
            .FirstOrDefaultAsync(
                l => l.CommentId == request.CommentId && l.UserId == _currentUser.Id,
                cancellationToken);

        if (existing != null)
        {
            _context.CommentLikes.Remove(existing);
            comment.LikesCount = comment.LikesCount > 0 ? comment.LikesCount - 1 : 0;
        }
        else
        {
            _context.CommentLikes.Add(new CommentLike
            {
                CommentId = request.CommentId,
                UserId = _currentUser.Id,
                Created = DateTimeOffset.UtcNow,
            });
            comment.LikesCount++;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return new CommentLikeStateDto
        {
            LikesCount = comment.LikesCount,
            Liked = existing == null,
        };
    }
}
