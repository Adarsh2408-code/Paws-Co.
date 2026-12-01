using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.UpdateLesson;

[Authorize]
public record UpdateLessonCommand : IRequest
{
    public int LessonId { get; init; }
    public string? Title { get; init; }
    public string? VideoUrl { get; init; }
    public int? DurationSeconds { get; init; }
}

public class UpdateLessonCommandHandler : IRequestHandler<UpdateLessonCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UpdateLessonCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(UpdateLessonCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var lesson = await _context.Lessons
            .Include(l => l.Course)
            .FirstOrDefaultAsync(l => l.Id == request.LessonId, cancellationToken);

        if (lesson == null)
        {
            throw new NotFoundException(request.LessonId.ToString(), nameof(Domain.Entities.Lesson));
        }

        if (lesson.Course.CreatorUserId != _user.Id)
        {
            throw new ForbiddenAccessException();
        }

        if (request.Title != null)
        {
            lesson.Title = request.Title.Trim();
        }

        if (request.VideoUrl != null)
        {
            lesson.VideoUrl = string.IsNullOrWhiteSpace(request.VideoUrl) ? null : request.VideoUrl.Trim();
        }

        if (request.DurationSeconds.HasValue)
        {
            lesson.DurationSeconds = request.DurationSeconds;
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}

public class UpdateLessonCommandValidator : AbstractValidator<UpdateLessonCommand>
{
    public UpdateLessonCommandValidator()
    {
        RuleFor(x => x.LessonId).GreaterThan(0);
        RuleFor(x => x.Title).MaximumLength(500).When(x => x.Title != null);
        RuleFor(x => x.VideoUrl).MaximumLength(2000).When(x => x.VideoUrl != null);
    }
}
