using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Application.Courses;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Courses.Queries.GetMyEnrolledCourses;

[Authorize]
public record GetMyEnrolledCoursesQuery : IRequest<List<EnrolledCourseListItemDto>>
{
    public int Skip { get; init; }
    public int Take { get; init; } = 30;
}

public class GetMyEnrolledCoursesQueryHandler : IRequestHandler<GetMyEnrolledCoursesQuery, List<EnrolledCourseListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetMyEnrolledCoursesQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<List<EnrolledCourseListItemDto>> Handle(GetMyEnrolledCoursesQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var take = Math.Clamp(request.Take, 1, 100);
        var skip = Math.Max(0, request.Skip);

        var enrolledCourseIds = await _context.CourseEnrollments
            .AsNoTracking()
            .Where(e => e.UserId == _user.Id)
            .Select(e => e.CourseId)
            .Distinct()
            .ToListAsync(cancellationToken);

        if (enrolledCourseIds.Count == 0)
        {
            return [];
        }

        var courses = await _context.Courses
            .AsNoTracking()
            .Where(c => enrolledCourseIds.Contains(c.Id) && c.Status == CourseStatus.Published)
            .Include(c => c.Lessons)
            .OrderByDescending(c => c.LastModified)
            .Skip(skip)
            .Take(take)
            .ToListAsync(cancellationToken);

        if (courses.Count == 0)
        {
            return [];
        }

        var allLessonIds = courses.SelectMany(c => c.Lessons.Select(l => l.Id)).Distinct().ToList();

        var completedLessonIds = await _context.LessonProgresses
            .AsNoTracking()
            .Where(p =>
                p.UserId == _user.Id &&
                p.IsCompleted &&
                allLessonIds.Contains(p.LessonId))
            .Select(p => p.LessonId)
            .ToListAsync(cancellationToken);

        var completedSet = completedLessonIds.ToHashSet();

        return courses.ConvertAll(course =>
        {
            var total = course.Lessons.Count;
            var done = total == 0 ? 0 : course.Lessons.Count(l => completedSet.Contains(l.Id));
            var pct = total == 0 ? 0 : (int)System.Math.Round(100.0 * done / total);

            return new EnrolledCourseListItemDto
            {
                Id = course.Id,
                Title = course.Title,
                Description = course.Description,
                ThumbnailUrl = course.ThumbnailUrl,
                Category = course.Category,
                Price = course.Price,
                IsFree = course.IsFree,
                Status = (int)course.Status,
                LessonCount = total,
                CreatorUserId = course.CreatorUserId,
                ViewCount = course.ViewCount,
                ProgressPercent = pct,
            };
        });
    }
}
