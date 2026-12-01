using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Application.Courses;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Queries.GetCourseById;

[Authorize]
public record GetCourseByIdQuery(int CourseId) : IRequest<CourseDetailDto>;

public class GetCourseByIdQueryHandler : IRequestHandler<GetCourseByIdQuery, CourseDetailDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetCourseByIdQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<CourseDetailDto> Handle(GetCourseByIdQuery request, CancellationToken cancellationToken)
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
            throw new NotFoundException(request.CourseId.ToString(), nameof(Course));
        }

        var isCreator = course.CreatorUserId == _user.Id;
        if (!isCreator && course.Status != CourseStatus.Published)
        {
            throw new NotFoundException(request.CourseId.ToString(), nameof(Course));
        }

        var lessonIds = course.Lessons.Select(l => l.Id).ToList();

        var isEnrolled = await _context.CourseEnrollments.AsNoTracking()
            .AnyAsync(e => e.CourseId == course.Id && e.UserId == _user.Id, cancellationToken);

        var progress = await _context.LessonProgresses.AsNoTracking()
            .Where(p => p.UserId == _user.Id && lessonIds.Contains(p.LessonId))
            .ToDictionaryAsync(p => p.LessonId, cancellationToken);

        var revealVideos = isCreator || isEnrolled;

        var lessons = course.Lessons
            .OrderBy(l => l.SortOrder)
            .Select(l =>
            {
                progress.TryGetValue(l.Id, out var p);
                return new LessonItemDto
                {
                    Id = l.Id,
                    Title = l.Title,
                    VideoUrl = revealVideos ? l.VideoUrl : null,
                    SortOrder = l.SortOrder,
                    DurationSeconds = l.DurationSeconds,
                    IsCompleted = p?.IsCompleted ?? false,
                    LastPositionSeconds = p?.LastPositionSeconds ?? 0,
                };
            })
            .ToList();

        return new CourseDetailDto
        {
            Id = course.Id,
            Title = course.Title,
            Description = course.Description,
            ThumbnailUrl = course.ThumbnailUrl,
            PreviewVideoUrl = course.PreviewVideoUrl,
            Category = course.Category,
            Price = course.Price,
            IsFree = course.IsFree,
            Status = (int)course.Status,
            Version = course.Version,
            CreatorUserId = course.CreatorUserId,
            ViewCount = course.ViewCount,
            Lessons = lessons,
            IsEnrolled = isEnrolled,
            IsCreator = isCreator,
        };
    }
}
