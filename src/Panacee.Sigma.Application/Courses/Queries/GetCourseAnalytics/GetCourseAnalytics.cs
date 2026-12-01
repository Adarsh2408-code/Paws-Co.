using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Application.Courses;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Queries.GetCourseAnalytics;

[Authorize]
public record GetCourseAnalyticsQuery(int CourseId) : IRequest<CourseAnalyticsDto>;

public class GetCourseAnalyticsQueryHandler : IRequestHandler<GetCourseAnalyticsQuery, CourseAnalyticsDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetCourseAnalyticsQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<CourseAnalyticsDto> Handle(GetCourseAnalyticsQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var course = await _context.Courses
            .AsNoTracking()
            .Include(c => c.Lessons)
            .FirstOrDefaultAsync(c => c.Id == request.CourseId, cancellationToken);

        if (course == null)
        {
            throw new NotFoundException(request.CourseId.ToString(), nameof(Domain.Entities.Course));
        }

        if (course.CreatorUserId != _user.Id)
        {
            throw new ForbiddenAccessException();
        }

        var lessonCount = course.Lessons.Count;
        var enrollmentCount = await _context.CourseEnrollments.CountAsync(e => e.CourseId == course.Id, cancellationToken);

        var lessonIds = course.Lessons.Select(l => l.Id).ToList();
        var completedByLesson = await _context.LessonProgresses.AsNoTracking()
            .Where(p => lessonIds.Contains(p.LessonId) && p.IsCompleted)
            .GroupBy(p => p.LessonId)
            .Select(g => new { LessonId = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var completedMap = completedByLesson.ToDictionary(x => x.LessonId, x => x.Count);

        var fullyCompletedEnrollments = 0;
        if (lessonCount > 0 && enrollmentCount > 0)
        {
            fullyCompletedEnrollments = await (
                from p in _context.LessonProgresses.AsNoTracking()
                join e in _context.CourseEnrollments.AsNoTracking() on p.UserId equals e.UserId
                where e.CourseId == course.Id && lessonIds.Contains(p.LessonId) && p.IsCompleted
                group p by p.UserId into g
                where g.Count() >= lessonCount
                select g.Key).CountAsync(cancellationToken);
        }

        var completionRate = enrollmentCount == 0
            ? 0
            : (double)fullyCompletedEnrollments / enrollmentCount;

        var lessonStats = course.Lessons
            .OrderBy(l => l.SortOrder)
            .Select(l => new LessonCompletionStatDto
            {
                LessonId = l.Id,
                Title = l.Title,
                CompletedCount = completedMap.TryGetValue(l.Id, out var c) ? c : 0,
            })
            .ToList();

        return new CourseAnalyticsDto
        {
            CourseId = course.Id,
            ViewCount = course.ViewCount,
            EnrollmentCount = enrollmentCount,
            CompletionRate = completionRate,
            LessonCompletionCounts = lessonStats,
        };
    }
}
