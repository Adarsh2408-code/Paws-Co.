using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.Reports.Queries.GetReports;

[Authorize(Roles = "Admin,Moderator")]
public record GetReportsQuery : IRequest<List<ReportDto>>
{
    public ReportStatus? Status { get; init; }
    public ReportTargetType? TargetType { get; init; }
    public string? ReporterUserId { get; init; }
    public int Take { get; init; } = 100;
}

public class GetReportsQueryHandler : IRequestHandler<GetReportsQuery, List<ReportDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetReportsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<ReportDto>> Handle(GetReportsQuery request, CancellationToken cancellationToken)
    {
        var query = _context.Reports.AsNoTracking().AsQueryable();

        if (request.Status.HasValue)
        {
            query = query.Where(x => x.Status == request.Status.Value);
        }

        if (request.TargetType.HasValue)
        {
            query = query.Where(x => x.TargetType == request.TargetType.Value);
        }

        if (!string.IsNullOrWhiteSpace(request.ReporterUserId))
        {
            query = query.Where(x => x.ReporterUserId == request.ReporterUserId);
        }

        var take = Math.Clamp(request.Take, 1, 500);

        return await query
            .OrderByDescending(x => x.Created)
            .Take(take)
            .ProjectTo<ReportDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
