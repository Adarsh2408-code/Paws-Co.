using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.SetCourseDraft;

[Authorize]
public record SetCourseDraftCommand(int CourseId) : IRequest;

public class SetCourseDraftCommandHandler : IRequestHandler<SetCourseDraftCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public SetCourseDraftCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(SetCourseDraftCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var course = await _context.Courses.FirstOrDefaultAsync(c => c.Id == request.CourseId, cancellationToken);
        if (course == null)
        {
            throw new NotFoundException(request.CourseId.ToString(), nameof(Domain.Entities.Course));
        }

        if (course.CreatorUserId != _user.Id)
        {
            throw new ForbiddenAccessException();
        }

        course.Status = CourseStatus.Draft;
        course.DraftSavedAt = DateTimeOffset.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
