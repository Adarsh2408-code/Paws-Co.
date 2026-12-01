using FluentValidation.Results;
using Microsoft.EntityFrameworkCore;
using AppValidationException = Panacee.Sigma.Application.Common.Exceptions.ValidationException;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Reports.Commands.CreateReport;

[Authorize]
public record CreateReportCommand : IRequest<int>
{
    public ReportTargetType TargetType { get; init; }
    public required string TargetId { get; init; }
    public required string Reason { get; init; }
    public string? Details { get; init; }
    public ReportSeverity Severity { get; init; } = ReportSeverity.Medium;
}

public class CreateReportCommandHandler : IRequestHandler<CreateReportCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public CreateReportCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<int> Handle(CreateReportCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var tid = request.TargetId.Trim();
        await EnsureTargetExistsAsync(request.TargetType, tid, cancellationToken);

        var pendingDuplicate = await _context.Reports.AsNoTracking()
            .FirstOrDefaultAsync(
                r =>
                    r.ReporterUserId == _currentUser.Id &&
                    r.TargetType == request.TargetType &&
                    r.TargetId == tid &&
                    r.Status == ReportStatus.Pending,
                cancellationToken);
        if (pendingDuplicate is not null)
        {
            return pendingDuplicate.Id;
        }

        var entity = new Report
        {
            ReporterUserId = _currentUser.Id,
            TargetType = request.TargetType,
            TargetId = tid,
            Reason = request.Reason.Trim(),
            Details = request.Details?.Trim(),
            Severity = request.Severity,
            Status = ReportStatus.Pending
        };

        _context.Reports.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        return entity.Id;
    }

    private async Task EnsureTargetExistsAsync(ReportTargetType targetType, string targetId, CancellationToken cancellationToken)
    {
        switch (targetType)
        {
            case ReportTargetType.Post:
                if (!int.TryParse(targetId, out var postId) ||
                    !await _context.Posts.AsNoTracking().AnyAsync(p => p.Id == postId, cancellationToken))
                {
                    throw new AppValidationException(new[]
                    {
                        new ValidationFailure(nameof(CreateReportCommand.TargetId), "Report target post was not found."),
                    });
                }

                break;
            case ReportTargetType.Comment:
                if (!int.TryParse(targetId, out var commentId) ||
                    !await _context.Comments.AsNoTracking().AnyAsync(c => c.Id == commentId, cancellationToken))
                {
                    throw new AppValidationException(new[]
                    {
                        new ValidationFailure(nameof(CreateReportCommand.TargetId), "Report target comment was not found."),
                    });
                }

                break;
            case ReportTargetType.Course:
                if (!int.TryParse(targetId, out var courseId) ||
                    !await _context.Courses.AsNoTracking().AnyAsync(c => c.Id == courseId, cancellationToken))
                {
                    throw new AppValidationException(new[]
                    {
                        new ValidationFailure(nameof(CreateReportCommand.TargetId), "Report target course was not found."),
                    });
                }

                break;
            case ReportTargetType.User:
                if (!await _context.UserDetails.AsNoTracking().AnyAsync(u => u.UserId == targetId, cancellationToken))
                {
                    throw new AppValidationException(new[]
                    {
                        new ValidationFailure(nameof(CreateReportCommand.TargetId), "Report target user was not found."),
                    });
                }

                break;
            case ReportTargetType.Story:
                if (!int.TryParse(targetId, out var storyId) ||
                    !await _context.StoriesTables.AsNoTracking().AnyAsync(s => s.Id == storyId, cancellationToken))
                {
                    throw new AppValidationException(new[]
                    {
                        new ValidationFailure(nameof(CreateReportCommand.TargetId), "Report target story was not found."),
                    });
                }

                break;
            case ReportTargetType.Message:
            default:
                break;
        }
    }
}

public class CreateReportCommandValidator : AbstractValidator<CreateReportCommand>
{
    public CreateReportCommandValidator()
    {
        RuleFor(x => x.TargetId)
            .NotEmpty()
            .MaximumLength(100);

        RuleFor(x => x.Reason)
            .NotEmpty()
            .MaximumLength(500);

        RuleFor(x => x.Details)
            .MaximumLength(4000);
    }
}
