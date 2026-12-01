using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Application.Courses;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Courses.Queries.GetCourses;

[Authorize]
public record GetCoursesQuery : IRequest<List<CourseListItemDto>>
{
    public int Skip { get; init; }
    public int Take { get; init; } = 20;

    /// <summary>Optional: filter to one creator's published courses (e.g. profile tab).</summary>
    public string? CreatorUserId { get; init; }
}

public class GetCoursesQueryHandler : IRequestHandler<GetCoursesQuery, List<CourseListItemDto>>
{
    private readonly IApplicationDbContext _context;

    public GetCoursesQueryHandler(IApplicationDbContext context) => _context = context;

    public async Task<List<CourseListItemDto>> Handle(GetCoursesQuery request, CancellationToken cancellationToken)
    {
        var take = Math.Clamp(request.Take, 1, 100);
        var query = _context.Courses.AsNoTracking().Where(c => c.Status == CourseStatus.Published);

        if (!string.IsNullOrWhiteSpace(request.CreatorUserId))
        {
            query = query.Where(c => c.CreatorUserId == request.CreatorUserId);
        }

        return await query
            .OrderByDescending(c => c.LastModified)
            .Skip(request.Skip)
            .Take(take)
            .Select(c => new CourseListItemDto
            {
                Id = c.Id,
                Title = c.Title,
                Description = c.Description,
                ThumbnailUrl = c.ThumbnailUrl,
                Category = c.Category,
                Price = c.Price,
                IsFree = c.IsFree,
                Status = (int)c.Status,
                LessonCount = c.Lessons.Count,
                CreatorUserId = c.CreatorUserId,
                ViewCount = c.ViewCount,
            })
            .ToListAsync(cancellationToken);
    }
}
