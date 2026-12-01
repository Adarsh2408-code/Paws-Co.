using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.UpdateLessonProgress;

[Authorize]
public record UpdateLessonProgressCommand : IRequest
{
    public int CourseId { get; init; }
    public int LessonId { get; init; }
    public int LastPositionSeconds { get; init; }
}

public class UpdateLessonProgressCommandHandler : IRequestHandler<UpdateLessonProgressCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UpdateLessonProgressCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(UpdateLessonProgressCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var lesson = await _context.Lessons
            .Include(l => l.Course)
            .FirstOrDefaultAsync(l => l.Id == request.LessonId && l.CourseId == request.CourseId, cancellationToken);

        if (lesson == null)
        {
            throw new NotFoundException(request.LessonId.ToString(), nameof(Lesson));
        }

        if (lesson.Course.Status != CourseStatus.Published && lesson.Course.CreatorUserId != _user.Id)
        {
            throw new NotFoundException(request.LessonId.ToString(), nameof(Lesson));
        }

        var enrolled = await _context.CourseEnrollments.AnyAsync(
            e => e.CourseId == request.CourseId && e.UserId == _user.Id,
            cancellationToken);

        if (!enrolled && lesson.Course.CreatorUserId != _user.Id)
        {
            throw new ForbiddenAccessException();
        }

        var progress = await _context.LessonProgresses
            .FirstOrDefaultAsync(
                p => p.LessonId == request.LessonId && p.UserId == _user.Id,
                cancellationToken);

        if (progress == null)
        {
            progress = new LessonProgress
            {
                LessonId = request.LessonId,
                UserId = _user.Id,
                LastPositionSeconds = Math.Max(0, request.LastPositionSeconds),
            };
            _context.LessonProgresses.Add(progress);
        }
        else
        {
            progress.LastPositionSeconds = Math.Max(0, request.LastPositionSeconds);
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}

public class UpdateLessonProgressCommandValidator : AbstractValidator<UpdateLessonProgressCommand>
{
    public UpdateLessonProgressCommandValidator()
    {
        RuleFor(x => x.CourseId).GreaterThan(0);
        RuleFor(x => x.LessonId).GreaterThan(0);
        RuleFor(x => x.LastPositionSeconds).GreaterThanOrEqualTo(0);
    }
}
