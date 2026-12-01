using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Application.Courses;

namespace Panacee.Sigma.Application.Courses.Queries.GetMyCourses;

[Authorize]
public record GetMyCoursesQuery : IRequest<List<CourseListItemDto>>
{
    public int Skip { get; init; }
    public int Take { get; init; } = 50;
}

public class GetMyCoursesQueryHandler : IRequestHandler<GetMyCoursesQuery, List<CourseListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetMyCoursesQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<List<CourseListItemDto>> Handle(GetMyCoursesQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var take = Math.Clamp(request.Take, 1, 100);

        return await _context.Courses.AsNoTracking()
            .Where(c => c.CreatorUserId == _user.Id)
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
