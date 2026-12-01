using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Comments.Commands.UpdateCommentLikeCount;

public record UpdateCommentLikeCountCommand(int CommentId, bool Increment) : IRequest<int>;

public class UpdateCommentLikeCountCommandHandler : IRequestHandler<UpdateCommentLikeCountCommand, int>
{
    private readonly IApplicationDbContext _context;

    public UpdateCommentLikeCountCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> Handle(UpdateCommentLikeCountCommand request, CancellationToken cancellationToken)
    {
        var affectedRows = await _context.Comments
            .Where(c => c.Id == request.CommentId && !c.IsRemoved)
            .ExecuteUpdateAsync(
                s => s.SetProperty(
                    c => c.LikesCount,
                    c => request.Increment
                        ? c.LikesCount + 1
                        : (c.LikesCount > 0 ? c.LikesCount - 1 : 0)),
                cancellationToken);

        if (affectedRows == 0)
        {
            throw new Exception($"Comment with ID {request.CommentId} not found or removed.");
        }

        var updated = await _context.Comments
            .AsNoTracking()
            .Where(c => c.Id == request.CommentId)
            .Select(c => new { c.LikesCount })
            .FirstOrDefaultAsync(cancellationToken);

        return updated?.LikesCount ?? 0;
    }
}
