using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Posts.Queries.GetPosts;

namespace Panacee.Sigma.Application.Posts.Queries.GetPostById;

public record GetPostByIdQuery(int PostId) : IRequest<PostDto?>;

public class GetPostByIdQueryHandler : IRequestHandler<GetPostByIdQuery, PostDto?>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetPostByIdQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<PostDto?> Handle(GetPostByIdQuery request, CancellationToken cancellationToken)
    {
        var currentUserId = _currentUser.Id;

        var now = DateTimeOffset.UtcNow;

        var row = await (
                from p in _context.Posts
                join u in _context.UserDetails on p.UserId equals u.UserId into uj
                from u in uj.DefaultIfEmpty()
                let draftScheduleOk =
                    p.UserId == currentUserId ||
                    (!p.IsDraft && (p.ScheduledForUtc == null || p.ScheduledForUtc <= now))
                where p.Id == request.PostId &&
                      draftScheduleOk
                select new { p, u })
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        if (row is null)
        {
            return null;
        }

        var post = row.p;
        var detail = row.u;

        PostCourseSummaryDto? courseDto = null;
        if (post.CourseListingId is { } courseId)
        {
            var c = await _context.Courses.AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == courseId, cancellationToken);
            if (c != null)
            {
                courseDto = new PostCourseSummaryDto
                {
                    Id = c.Id,
                    Title = c.Title,
                    ThumbnailUrl = c.ThumbnailUrl,
                    IsFree = c.IsFree,
                    Price = c.Price,
                };
            }
        }

        return new PostDto
        {
            Id = post.Id,
            UserId = post.UserId,
            UserName = detail != null ? detail.UserName : post.UserId,
            Content = post.Content,
            Hashtags = post.Hashtags,
            Location = post.Location,
            MediaUrl = post.MediaUrl,
            PostType = post.PostType,
            Created = post.Created,
            CommentCount = await _context.Comments.CountAsync(
                c => c.PostId == post.Id && !c.IsRemoved,
                cancellationToken),
            LikesCount = post.LikesCount,
            ViewCount = post.ViewCount,
            UserProfileImage = detail != null ? detail.ProfileImage : null,
            AltText = post.AltText,
            ContentWarning = post.ContentWarning,
            CategoryKey = post.CategoryKey,
            Visibility = post.Visibility,
            PinnedAt = post.PinnedAt,
            IsDraft = post.IsDraft,
            ProductListingId = post.ProductListingId,
            ServiceOfferingId = post.ServiceOfferingId,
            CourseListingId = post.CourseListingId,
            Course = courseDto,
            Medias = await _context.PostMedias
                .AsNoTracking()
                .Where(m => m.PostId == post.Id)
                .OrderBy(m => m.SortOrder)
                .Select(m => new PostMediaDto
                {
                    MediaUrl = m.MediaUrl,
                    SortOrder = m.SortOrder,
                    ThumbnailUrl = m.ThumbnailUrl,
                    MediaKind = m.MediaKind,
                })
                .ToListAsync(cancellationToken),
        };
    }
}
