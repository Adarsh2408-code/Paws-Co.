using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.AuditLogs.Commands.CreateAuditLog;

[Authorize(Roles = "Admin,Moderator")]
public record CreateAuditLogCommand : IRequest<int>
{
    public required string Action { get; init; }
    public required string EntityType { get; init; }
    public string? EntityId { get; init; }
    public string? MetadataJson { get; init; }
    public AuditLogLevel Level { get; init; } = AuditLogLevel.Info;
    public string? Source { get; init; }
}

public class CreateAuditLogCommandHandler : IRequestHandler<CreateAuditLogCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public CreateAuditLogCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<int> Handle(CreateAuditLogCommand request, CancellationToken cancellationToken)
    {
        var entity = new AuditLog
        {
            ActorUserId = _currentUser.Id,
            Action = request.Action.Trim(),
            EntityType = request.EntityType.Trim(),
            EntityId = request.EntityId?.Trim(),
            MetadataJson = request.MetadataJson,
            Level = request.Level,
            Source = request.Source?.Trim()
        };

        _context.AuditLogs.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        return entity.Id;
    }
}

public class CreateAuditLogCommandValidator : AbstractValidator<CreateAuditLogCommand>
{
    public CreateAuditLogCommandValidator()
    {
        RuleFor(x => x.Action).NotEmpty().MaximumLength(180);
        RuleFor(x => x.EntityType).NotEmpty().MaximumLength(120);
        RuleFor(x => x.EntityId).MaximumLength(100);
        RuleFor(x => x.Source).MaximumLength(120);
    }
}
