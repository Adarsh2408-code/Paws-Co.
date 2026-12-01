using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.StoriesTables;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Queries.GetStoriesTableById;

public record GetStoriesTableByIdQuery(int Id) : IRequest<StoriesTableDto>;

public class GetStoriesTableByIdQueryHandler : IRequestHandler<GetStoriesTableByIdQuery, StoriesTableDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetStoriesTableByIdQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<StoriesTableDto> Handle(GetStoriesTableByIdQuery request, CancellationToken cancellationToken)
    {
        var currentUserId = _currentUser.Id ?? string.Empty;
        var row = await (
            from s in _context.StoriesTables.AsNoTracking()
            join p in _context.Posts.AsNoTracking() on s.PostId equals p.Id
            join u in _context.UserDetails.AsNoTracking() on p.UserId equals u.UserId into uj
            from u in uj.DefaultIfEmpty()
            where s.Id == request.Id
            select new { Story = s, Post = p, User = u }
        ).FirstOrDefaultAsync(cancellationToken);

        if (row == null)
        {
            throw new NotFoundException(request.Id.ToString(), nameof(StoriesTable));
        }

        if (row.Story.Expiration <= DateTimeOffset.UtcNow && row.Post.UserId != currentUserId)
        {
            throw new NotFoundException(request.Id.ToString(), nameof(StoriesTable));
        }

        var viewers = StoriesTableJson.ParseViewerIds(row.Story.ViewersId);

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
            ViewerCount = viewers.Count,
            IsOwner = row.Post.UserId == currentUserId,
            HasViewed = !string.IsNullOrWhiteSpace(currentUserId) && viewers.Contains(currentUserId),
            Expiration = row.Story.Expiration,
            Created = row.Story.Created,
        };
    }
}
