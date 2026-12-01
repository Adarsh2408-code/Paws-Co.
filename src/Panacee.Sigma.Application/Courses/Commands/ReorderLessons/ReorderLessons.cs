using FluentValidation;
using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.ReorderLessons;

[Authorize]
public record ReorderLessonsCommand : IRequest
{
    public int CourseId { get; init; }
    public required IReadOnlyList<LessonOrderItem> Order { get; init; }
}

public record LessonOrderItem
{
    public int LessonId { get; init; }
    public int SortOrder { get; init; }
}

public class ReorderLessonsCommandHandler : IRequestHandler<ReorderLessonsCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public ReorderLessonsCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(ReorderLessonsCommand request, CancellationToken cancellationToken)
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

        var ids = course.Lessons.Select(l => l.Id).ToHashSet();
        foreach (var item in request.Order)
        {
            if (!ids.Contains(item.LessonId))
            {
                throw new Common.Exceptions.ValidationException(new[]
                {
                    new ValidationFailure("Order", $"Lesson {item.LessonId} is not in this course."),
                });
            }
        }

        foreach (var item in request.Order)
        {
            var lesson = course.Lessons.First(l => l.Id == item.LessonId);
            lesson.SortOrder = item.SortOrder;
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}

public class ReorderLessonsCommandValidator : AbstractValidator<ReorderLessonsCommand>
{
    public ReorderLessonsCommandValidator()
    {
        RuleFor(x => x.CourseId).GreaterThan(0);
        RuleFor(x => x.Order).NotEmpty();
    }
}
