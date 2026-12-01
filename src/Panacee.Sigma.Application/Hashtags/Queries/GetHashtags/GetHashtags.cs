using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.Hashtags.Queries.GetHashtags;

public record GetHashtagsQuery : IRequest<List<HashtagDto>>
{
    public string? Search { get; init; }
    public int Take { get; init; } = 20;
}

public class GetHashtagsQueryHandler : IRequestHandler<GetHashtagsQuery, List<HashtagDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetHashtagsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<HashtagDto>> Handle(GetHashtagsQuery request, CancellationToken cancellationToken)
    {
        var query = _context.Hashtags
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var normalized = request.Search.Trim().TrimStart('#').ToLowerInvariant();
            query = query.Where(x => x.NormalizedName.Contains(normalized));
        }

        var take = Math.Clamp(request.Take, 1, 100);

        return await query
            .OrderByDescending(x => x.UsageCount)
            .ThenBy(x => x.Name)
            .Take(take)
            .ProjectTo<HashtagDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
