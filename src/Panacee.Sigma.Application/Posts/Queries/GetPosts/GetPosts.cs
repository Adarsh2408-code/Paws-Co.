using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Posts.Queries.GetPosts;

public record GetPostsQuery : IRequest<List<PostDto>>
{
    public string? UserId { get; init; }
    public Panacee.Sigma.Domain.Enums.PostType? PostType { get; init; }

    /// <summary>Optional page size; when omitted, defaults to 25 (max 100).</summary>
    public int? Take { get; init; }

    public int Skip { get; init; }

    /// <summary>Current user&apos;s drafts only (author).</summary>
    public bool DraftsOnly { get; init; }
}

public class GetPostsQueryHandler : IRequestHandler<GetPostsQuery, List<PostDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetPostsQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<PostDto>> Handle(GetPostsQuery request, CancellationToken cancellationToken)
    {
        var currentUserId = _currentUser.Id;

        var now = DateTimeOffset.UtcNow;

        var filtered = from p in _context.Posts
                       join u in _context.UserDetails on p.UserId equals u.UserId into uj
                       from u in uj.DefaultIfEmpty()
                       join c in _context.Courses on p.CourseListingId equals c.Id into cj
                       from c in cj.DefaultIfEmpty()
                       let draftScheduleOk =
                           p.UserId == currentUserId ||
                           (!p.IsDraft && (p.ScheduledForUtc == null || p.ScheduledForUtc <= now))
                       where (request.DraftsOnly
                              ? p.UserId == currentUserId && p.IsDraft
                              : (request.UserId == null || p.UserId == request.UserId) &&
                                draftScheduleOk) &&
                             (request.PostType == null || p.PostType == request.PostType)
                       select new { p, u, c };

        var ownTimeline = !string.IsNullOrEmpty(currentUserId) &&
                          !request.DraftsOnly &&
                          request.UserId == currentUserId;

        var ordered = ownTimeline
            ? filtered
                .OrderByDescending(x => x.p.PinnedAt != null)
                .ThenByDescending(x => x.p.PinnedAt)
                .ThenByDescending(x => x.p.Created)
            : filtered.OrderByDescending(x => x.p.Created);

        var query = ordered.Select(x => new PostDto
        {
            Id = x.p.Id,
            UserId = x.p.UserId,
            UserName = x.u != null ? x.u.UserName : x.p.UserId,
            Content = x.p.Content,
            Hashtags = x.p.Hashtags,
            Location = x.p.Location,
            MediaUrl = x.p.MediaUrl,
            PostType = x.p.PostType,
            Created = x.p.Created,
            CommentCount = x.p.Comments.Count(c => !c.IsRemoved),
            LikesCount = x.p.LikesCount,
            ViewCount = x.p.ViewCount,
            UserProfileImage = x.u != null ? x.u.ProfileImage : null,
            AltText = x.p.AltText,
            ContentWarning = x.p.ContentWarning,
            CategoryKey = x.p.CategoryKey,
            Visibility = x.p.Visibility,
            PinnedAt = x.p.PinnedAt,
            IsDraft = x.p.IsDraft,
            ProductListingId = x.p.ProductListingId,
            ServiceOfferingId = x.p.ServiceOfferingId,
            CourseListingId = x.p.CourseListingId,
            Course = x.c != null
                ? new PostCourseSummaryDto
                {
                    Id = x.c.Id,
                    Title = x.c.Title,
                    ThumbnailUrl = x.c.ThumbnailUrl,
                    IsFree = x.c.IsFree,
                    Price = x.c.Price,
                }
                : null,
            Medias = x.p.PostMedias
                .OrderBy(m => m.SortOrder)
                .Select(m => new PostMediaDto
                {
                    MediaUrl = m.MediaUrl,
                    SortOrder = m.SortOrder,
                    ThumbnailUrl = m.ThumbnailUrl,
                    MediaKind = m.MediaKind,
                })
                .ToList(),
        });

        var effectiveTake = request.Take ?? 25;
        var take = Math.Clamp(effectiveTake, 1, 100);
        var skip = Math.Max(0, request.Skip);
        return await query.AsNoTracking().Skip(skip).Take(take).ToListAsync(cancellationToken);
    }
}
