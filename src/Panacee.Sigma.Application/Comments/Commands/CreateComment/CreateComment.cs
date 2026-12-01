using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Comments.Commands.CreateComment;

public record CreateCommentCommand : IRequest<CommentDto>
{
    public int PostId { get; init; }
    public required string Body { get; init; }
}

public class CreateCommentCommandHandler : IRequestHandler<CreateCommentCommand, CommentDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public CreateCommentCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<CommentDto> Handle(CreateCommentCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var post = await _context.Posts.FindAsync(new object[] { request.PostId }, cancellationToken);
        if (post == null)
        {
            throw new NotFoundException(request.PostId.ToString(), nameof(Post));
        }

        var entity = new Comment
        {
            PostId = request.PostId,
            UserId = _currentUser.Id,
            Body = request.Body.Trim(),
            IsRemoved = false,
        };

        _context.Comments.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        return await BuildDto(entity.Id, cancellationToken);
    }

    private async Task<CommentDto> BuildDto(int commentId, CancellationToken cancellationToken)
    {
        var row = await (
            from c in _context.Comments.AsNoTracking()
            join u in _context.UserDetails on c.UserId equals u.UserId into uj
            from u in uj.DefaultIfEmpty()
            where c.Id == commentId
            select new CommentDto
            {
                Id = c.Id,
                PostId = c.PostId,
                UserId = c.UserId,
                UserName = u != null ? u.UserName : c.UserId,
                Body = c.Body,
                Created = c.Created,
                IsRemoved = c.IsRemoved,
                LikesCount = c.LikesCount,
                LikedByCurrentUser = false,
            }).FirstAsync(cancellationToken);

        return row;
    }
}
