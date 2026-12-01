using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;
using Panacee.Sigma.Application.Common.Exceptions;

namespace Panacee.Sigma.Application.Courses.Commands.DeleteCourse;

[Authorize]
public record DeleteCourseCommand(int CourseId) : IRequest;

public class DeleteCourseCommandHandler : IRequestHandler<DeleteCourseCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public DeleteCourseCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(DeleteCourseCommand request, CancellationToken cancellationToken)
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

        var referencedByPosts = await _context.Posts.AsNoTracking()
            .AnyAsync(p => p.CourseListingId == request.CourseId, cancellationToken);
        if (referencedByPosts)
        {
            throw new ApiException(
                "Cannot delete this course while posts still reference it. Remove or edit those posts first.",
                "COURSE_REFERENCED_BY_POSTS",
                409);
        }

        _context.Courses.Remove(course);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
