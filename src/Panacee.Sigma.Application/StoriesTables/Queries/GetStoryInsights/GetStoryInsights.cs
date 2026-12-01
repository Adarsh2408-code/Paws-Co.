using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Queries.GetStoryInsights;

public record GetStoryInsightsQuery(int StoryId) : IRequest<StoriesTableDto>;

public class GetStoryInsightsQueryHandler : IRequestHandler<GetStoryInsightsQuery, StoriesTableDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetStoryInsightsQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<StoriesTableDto> Handle(GetStoryInsightsQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var row = await (
            from s in _context.StoriesTables.AsNoTracking()
            join p in _context.Posts.AsNoTracking() on s.PostId equals p.Id
            join u in _context.UserDetails.AsNoTracking() on p.UserId equals u.UserId into uj
            from u in uj.DefaultIfEmpty()
            where s.Id == request.StoryId
            select new { Story = s, Post = p, User = u }
        ).FirstOrDefaultAsync(cancellationToken);

        if (row == null)
        {
            throw new NotFoundException(request.StoryId.ToString(), nameof(StoriesTable));
        }

        if (row.Post.UserId != _currentUser.Id)
        {
            throw new UnauthorizedAccessException();
        }

        var viewerIds = StoriesTableJson.ParseViewerIds(row.Story.ViewersId);
        var replies = StoriesTableJson.ParseReplies(row.Story.Reaction);
        var replyUserIds = replies.Select(r => r.UserId).Distinct().ToList();

        var users = await _context.UserDetails.AsNoTracking()
            .Where(u => viewerIds.Contains(u.UserId) || replyUserIds.Contains(u.UserId))
            .ToDictionaryAsync(u => u.UserId, cancellationToken);

        return new StoriesTableDto
        {
            Id = row.Story.Id,
            PostId = row.Story.PostId,
            AuthorUserId = row.Post.UserId,
            AuthorUserName = row.User?.UserName ?? row.Post.UserId,
            AuthorProfileImage = row.User?.ProfileImage,
            MediaUrl = row.Post.MediaUrl,
            Content = row.Post.Content,
            ViewersId = row.Story.ViewersId,
            Replies = row.Story.Replies,
            Reaction = row.Story.Reaction,
            ViewerCount = viewerIds.Count,
            IsOwner = true,
            HasViewed = false,
            Expiration = row.Story.Expiration,
            Created = row.Story.Created,
            ViewerDetails = viewerIds
                .Select(id => new StoryViewerDto
                {
                    UserId = id,
                    UserName = users.TryGetValue(id, out var u) ? u.UserName : id,
                    ProfileImage = users.TryGetValue(id, out var pu) ? pu.ProfileImage : null,
                })
                .ToList(),
            ReplyDetails = replies
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new StoryReplyDto
                {
                    UserId = r.UserId,
                    UserName = users.TryGetValue(r.UserId, out var u) ? u.UserName : r.UserId,
                    ProfileImage = users.TryGetValue(r.UserId, out var pu) ? pu.ProfileImage : null,
                    Message = r.Message,
                    CreatedAt = r.CreatedAt,
                })
                .ToList(),
        };
    }
}
