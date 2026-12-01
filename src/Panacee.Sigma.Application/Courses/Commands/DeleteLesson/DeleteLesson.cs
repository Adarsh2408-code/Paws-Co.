using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.DeleteLesson;

[Authorize]
public record DeleteLessonCommand(int LessonId) : IRequest;

public class DeleteLessonCommandHandler : IRequestHandler<DeleteLessonCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public DeleteLessonCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(DeleteLessonCommand request, CancellationToken cancellationToken)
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

        _context.Lessons.Remove(lesson);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
