using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Comments.Queries.GetCommentsByPost;

public record GetCommentsByPostQuery(int PostId) : IRequest<List<CommentDto>>;

public class GetCommentsByPostQueryHandler : IRequestHandler<GetCommentsByPostQuery, List<CommentDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetCommentsByPostQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<CommentDto>> Handle(GetCommentsByPostQuery request, CancellationToken cancellationToken)
    {
        var postExists = await _context.Posts.AsNoTracking().AnyAsync(p => p.Id == request.PostId, cancellationToken);
        if (!postExists)
        {
            throw new NotFoundException(request.PostId.ToString(), nameof(Post));
        }

        var me = _currentUser.Id;
        if (string.IsNullOrEmpty(me))
        {
            return await (
                from c in _context.Comments.AsNoTracking()
                join u in _context.UserDetails on c.UserId equals u.UserId into uj
                from u in uj.DefaultIfEmpty()
                where c.PostId == request.PostId && !c.IsRemoved
                orderby c.Created ascending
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
                }).ToListAsync(cancellationToken);
        }

        return await (
            from c in _context.Comments.AsNoTracking()
            join u in _context.UserDetails on c.UserId equals u.UserId into uj
            from u in uj.DefaultIfEmpty()
            join l in _context.CommentLikes.AsNoTracking()
                on new { CommentId = c.Id, UserId = me } equals new { CommentId = l.CommentId, UserId = l.UserId } into lj
            from l in lj.DefaultIfEmpty()
            where c.PostId == request.PostId && !c.IsRemoved
            orderby c.Created ascending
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
                LikedByCurrentUser = l != null,
            }).ToListAsync(cancellationToken);
    }
}
