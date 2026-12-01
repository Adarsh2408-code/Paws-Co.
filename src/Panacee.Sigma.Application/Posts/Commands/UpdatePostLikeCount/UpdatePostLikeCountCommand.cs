using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Posts.Commands.UpdatePostLikeCount;

public record UpdatePostLikeCountCommand(int PostId, bool Increment) : IRequest<int>;

public class UpdatePostLikeCountCommandHandler : IRequestHandler<UpdatePostLikeCountCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UpdatePostLikeCountCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<int> Handle(UpdatePostLikeCountCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var post = await _context.Posts.FirstOrDefaultAsync(p => p.Id == request.PostId, cancellationToken);
        if (post is null)
        {
            throw new NotFoundException(request.PostId.ToString(), nameof(Post));
        }

        var existing = await _context.PostLikes
            .FirstOrDefaultAsync(
                l => l.PostId == request.PostId && l.UserId == _user.Id,
                cancellationToken);

        if (request.Increment)
        {
            if (existing is not null)
            {
                return post.LikesCount;
            }

            _context.PostLikes.Add(
                new PostLike
                {
                    PostId = request.PostId,
                    UserId = _user.Id,
                    Created = DateTimeOffset.UtcNow,
                });
            post.LikesCount++;
        }
        else
        {
            if (existing is null)
            {
                return post.LikesCount;
            }

            _context.PostLikes.Remove(existing);
            post.LikesCount = post.LikesCount > 0 ? post.LikesCount - 1 : 0;
        }

        await _context.SaveChangesAsync(cancellationToken);
        return post.LikesCount;
    }
}
