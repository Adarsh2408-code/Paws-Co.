using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.StoriesTables;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Queries.GetStoriesTables;

public record GetStoriesTablesQuery(int? PostId = null, bool ActiveOnly = true) : IRequest<List<StoriesTableDto>>;

public class GetStoriesTablesQueryHandler : IRequestHandler<GetStoriesTablesQuery, List<StoriesTableDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetStoriesTablesQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<StoriesTableDto>> Handle(GetStoriesTablesQuery request, CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var currentUserId = _currentUser.Id ?? string.Empty;

        var query =
            from s in _context.StoriesTables.AsNoTracking()
            join p in _context.Posts.AsNoTracking() on s.PostId equals p.Id
            join u in _context.UserDetails.AsNoTracking() on p.UserId equals u.UserId into uj
            from u in uj.DefaultIfEmpty()
            select new { Story = s, Post = p, User = u };

        if (request.PostId is { } postId)
        {
            query = query.Where(x => x.Story.PostId == postId);
        }

        if (request.ActiveOnly)
        {
            query = query.Where(x => x.Story.Expiration > now);
        }

        var rows = await query
            .OrderByDescending(x => x.Story.Created)
            .ToListAsync(cancellationToken);

        return rows.Select(x =>
            {
                var viewers = StoriesTableJson.ParseViewerIds(x.Story.ViewersId);
                return new StoriesTableDto
                {
                    Id = x.Story.Id,
                    PostId = x.Story.PostId,
                    AuthorUserId = x.Post.UserId,
                    AuthorUserName = x.User?.UserName ?? x.Post.UserId,
                    AuthorProfileImage = x.User?.ProfileImage,
                    MediaUrl = x.Post.MediaUrl,
                    Content = x.Post.Content,
                    ViewersId = x.Story.ViewersId,
                    Replies = x.Story.Replies,
                    Reaction = x.Story.Reaction,
                    ViewerCount = viewers.Count,
                    IsOwner = x.Post.UserId == currentUserId,
                    HasViewed = !string.IsNullOrWhiteSpace(currentUserId) && viewers.Contains(currentUserId),
                    Expiration = x.Story.Expiration,
                    Created = x.Story.Created,
                };
            })
            .ToList();
    }
}
