using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.AuditLogs.Queries.GetAuditLogs;

[Authorize(Roles = "Admin,Moderator")]
public record GetAuditLogsQuery : IRequest<List<AuditLogDto>>
{
    public string? ActorUserId { get; init; }
    public string? EntityType { get; init; }
    public AuditLogLevel? Level { get; init; }
    public int Take { get; init; } = 100;
}

public class GetAuditLogsQueryHandler : IRequestHandler<GetAuditLogsQuery, List<AuditLogDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetAuditLogsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<AuditLogDto>> Handle(GetAuditLogsQuery request, CancellationToken cancellationToken)
    {
        var query = _context.AuditLogs
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.ActorUserId))
        {
            query = query.Where(x => x.ActorUserId == request.ActorUserId);
        }

        if (!string.IsNullOrWhiteSpace(request.EntityType))
        {
            query = query.Where(x => x.EntityType == request.EntityType);
        }

        if (request.Level.HasValue)
        {
            query = query.Where(x => x.Level == request.Level.Value);
        }

        var take = Math.Clamp(request.Take, 1, 500);

        return await query
            .OrderByDescending(x => x.Created)
            .Take(take)
            .ProjectTo<AuditLogDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
