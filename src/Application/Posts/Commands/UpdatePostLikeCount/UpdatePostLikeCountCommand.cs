using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Posts.Commands.UpdatePostLikeCount;

public record UpdatePostLikeCountCommand(int PostId, bool Increment) : IRequest<int>;

public class UpdatePostLikeCountCommandHandler : IRequestHandler<UpdatePostLikeCountCommand, int>
{
    private readonly IApplicationDbContext _context;

    public UpdatePostLikeCountCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> Handle(UpdatePostLikeCountCommand request, CancellationToken cancellationToken)
    {
        // EF Core 7+ Bulk Update (Atomic)
        var affectedRows = await _context.Posts
            .Where(p => p.Id == request.PostId)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.LikesCount, 
                p => request.Increment ? p.LikesCount + 1 : (p.LikesCount > 0 ? p.LikesCount - 1 : 0)), cancellationToken);

        if (affectedRows == 0)
        {
            throw new Exception($"Post with ID {request.PostId} not found.");
        }

        // Return the updated count
        var updatedPost = await _context.Posts
            .AsNoTracking()
            .Where(p => p.Id == request.PostId)
            .Select(p => new { p.LikesCount })
            .FirstOrDefaultAsync(cancellationToken);

        return updatedPost?.LikesCount ?? 0;
    }
}
