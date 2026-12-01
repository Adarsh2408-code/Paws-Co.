using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Panacee.Sigma.Domain.Enums;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;
using Panacee.Sigma.Application.Common.Exceptions;

namespace Panacee.Sigma.Application.Courses.Commands.UpdateCourse;

[Authorize]
public record UpdateCourseCommand : IRequest
{
    public int CourseId { get; init; }
    public string? Title { get; init; }
    public string? Description { get; init; }
    public string? ThumbnailUrl { get; init; }
    public string? PreviewVideoUrl { get; init; }
    public string? Category { get; init; }
    public decimal? Price { get; init; }
    public bool? IsFree { get; init; }
}

public class UpdateCourseCommandHandler : IRequestHandler<UpdateCourseCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public UpdateCourseCommandHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task Handle(UpdateCourseCommand request, CancellationToken cancellationToken)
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

        if (request.Title != null)
        {
            course.Title = request.Title.Trim();
        }

        if (request.Description != null)
        {
            course.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        }

        if (request.ThumbnailUrl != null)
        {
            course.ThumbnailUrl = string.IsNullOrWhiteSpace(request.ThumbnailUrl) ? null : request.ThumbnailUrl.Trim();
        }

        if (request.PreviewVideoUrl != null)
        {
            course.PreviewVideoUrl = string.IsNullOrWhiteSpace(request.PreviewVideoUrl) ? null : request.PreviewVideoUrl.Trim();
        }

        if (request.Category != null)
        {
            course.Category = string.IsNullOrWhiteSpace(request.Category) ? null : request.Category.Trim();
        }

        if (request.Price.HasValue)
        {
            course.Price = request.Price.Value;
        }

        if (request.IsFree.HasValue)
        {
            course.IsFree = request.IsFree.Value;
            if (course.IsFree)
            {
                course.Price = 0;
            }
        }

        if (course.Status == CourseStatus.Draft)
        {
            course.DraftSavedAt = DateTimeOffset.UtcNow;
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}

public class UpdateCourseCommandValidator : AbstractValidator<UpdateCourseCommand>
{
    public UpdateCourseCommandValidator()
    {
        RuleFor(x => x.CourseId).GreaterThan(0);
        RuleFor(x => x.Title)
            .MaximumLength(500)
            .When(x => x.Title != null);
        RuleFor(x => x.Description)
            .MaximumLength(8000)
            .When(x => x.Description != null);
        RuleFor(x => x.ThumbnailUrl)
            .MaximumLength(2000)
            .When(x => x.ThumbnailUrl != null);
        RuleFor(x => x.PreviewVideoUrl)
            .MaximumLength(2000)
            .When(x => x.PreviewVideoUrl != null);
        RuleFor(x => x.Category)
            .MaximumLength(200)
            .When(x => x.Category != null);
        RuleFor(x => x.Price)
            .GreaterThanOrEqualTo(0)
            .When(x => x.Price.HasValue);
    }
}
