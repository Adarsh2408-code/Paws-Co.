using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.PublishCourse;

[Authorize]
public record PublishCourseCommand(int CourseId) : IRequest;

public class PublishCourseCommandHandler : IRequestHandler<PublishCourseCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public PublishCourseCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(PublishCourseCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var course = await _context.Courses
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

        if (course.Lessons.Count == 0)
        {
            throw new Common.Exceptions.ValidationException(new[]
            {
                new ValidationFailure("Course", "At least one lesson is required to publish."),
            });
        }

        foreach (var lesson in course.Lessons)
        {
            if (string.IsNullOrWhiteSpace(lesson.VideoUrl))
            {
                throw new Common.Exceptions.ValidationException(new[]
                {
                    new ValidationFailure("Lessons", $"Lesson \"{lesson.Title}\" needs a video URL to publish."),
                });
            }
        }

        course.Status = CourseStatus.Published;
        course.Version++;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
