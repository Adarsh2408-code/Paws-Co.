using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.EnrollInCourse;

[Authorize]
public record EnrollInCourseCommand(int CourseId) : IRequest;

public class EnrollInCourseCommandHandler : IRequestHandler<EnrollInCourseCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public EnrollInCourseCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(EnrollInCourseCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_user.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var course = await _context.Courses.AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.CourseId, cancellationToken);

        if (course == null)
        {
            throw new NotFoundException(request.CourseId.ToString(), nameof(Domain.Entities.Course));
        }

        if (course.Status != CourseStatus.Published)
        {
            throw new ForbiddenAccessException();
        }

        var exists = await _context.CourseEnrollments.AnyAsync(
            e => e.CourseId == request.CourseId && e.UserId == _user.Id,
            cancellationToken);

        if (exists)
        {
            return;
        }

        _context.CourseEnrollments.Add(new CourseEnrollment
        {
            CourseId = request.CourseId,
            UserId = _user.Id,
        });

        await _context.SaveChangesAsync(cancellationToken);
    }
}
