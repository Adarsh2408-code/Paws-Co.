using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Entities;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.CreateLesson;

[Authorize]
public record CreateLessonCommand : IRequest<int>
{
    public int CourseId { get; init; }
    public required string Title { get; init; }
    public string? VideoUrl { get; init; }
    public int? DurationSeconds { get; init; }
}

public class CreateLessonCommandHandler : IRequestHandler<CreateLessonCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public CreateLessonCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<int> Handle(CreateLessonCommand request, CancellationToken cancellationToken)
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

        var nextOrder = course.Lessons.Count == 0
            ? 0
            : course.Lessons.Max(l => l.SortOrder) + 1;

        var lesson = new Lesson
        {
            CourseId = course.Id,
            Title = request.Title.Trim(),
            VideoUrl = string.IsNullOrWhiteSpace(request.VideoUrl) ? null : request.VideoUrl.Trim(),
            SortOrder = nextOrder,
            DurationSeconds = request.DurationSeconds,
        };

        _context.Lessons.Add(lesson);
        await _context.SaveChangesAsync(cancellationToken);
        return lesson.Id;
    }
}

public class CreateLessonCommandValidator : AbstractValidator<CreateLessonCommand>
{
    public CreateLessonCommandValidator()
    {
        RuleFor(x => x.CourseId).GreaterThan(0);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(500);
        RuleFor(x => x.VideoUrl).MaximumLength(2000).When(x => x.VideoUrl != null);
    }
}
