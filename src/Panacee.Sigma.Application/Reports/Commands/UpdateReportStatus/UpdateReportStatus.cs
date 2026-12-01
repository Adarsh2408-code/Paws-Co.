using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.Reports.Commands.UpdateReportStatus;

[Authorize(Roles = "Admin,Moderator")]
public record UpdateReportStatusCommand : IRequest
{
    public int Id { get; init; }
    public ReportStatus Status { get; init; }
    public string? ReviewNotes { get; init; }
    public ReportSeverity? Severity { get; init; }
}

public class UpdateReportStatusCommandHandler : IRequestHandler<UpdateReportStatusCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public UpdateReportStatusCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(UpdateReportStatusCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.Reports
            .FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        entity.Status = request.Status;
        entity.ReviewNotes = request.ReviewNotes?.Trim();
        entity.ReviewedAt = DateTimeOffset.UtcNow;
        entity.ReviewedByUserId = _currentUser.Id;

        if (request.Severity.HasValue)
        {
            entity.Severity = request.Severity.Value;
        }

        await _context.SaveChangesAsync(cancellationToken);
    }
}

public class UpdateReportStatusCommandValidator : AbstractValidator<UpdateReportStatusCommand>
{
    public UpdateReportStatusCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.ReviewNotes).MaximumLength(2000);
    }
}
