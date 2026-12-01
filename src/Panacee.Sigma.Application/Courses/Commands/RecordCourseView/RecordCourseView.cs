using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Application.Courses.Commands.RecordCourseView;

[Authorize]
public record RecordCourseViewCommand(int CourseId) : IRequest;

public class RecordCourseViewCommandHandler : IRequestHandler<RecordCourseViewCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public RecordCourseViewCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(RecordCourseViewCommand request, CancellationToken cancellationToken)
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

        if (course.Status != CourseStatus.Published && course.CreatorUserId != _user.Id)
        {
            throw new NotFoundException(request.CourseId.ToString(), nameof(Domain.Entities.Course));
        }

        var already = await _context.CourseUserViews.AsNoTracking()
            .AnyAsync(v => v.CourseId == course.Id && v.UserId == _user.Id, cancellationToken);
        if (already)
        {
            return;
        }

        _context.CourseUserViews.Add(
            new CourseUserView
            {
                CourseId = course.Id,
                UserId = _user.Id,
                FirstViewedUtc = DateTimeOffset.UtcNow,
            });

        course.ViewCount++;
        await _context.SaveChangesAsync(cancellationToken);
    }
}
