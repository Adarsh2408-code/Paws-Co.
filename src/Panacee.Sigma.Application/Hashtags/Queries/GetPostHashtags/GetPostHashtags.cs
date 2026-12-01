using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Hashtags.Queries.GetPostHashtags;

public record GetPostHashtagsQuery(int PostId) : IRequest<List<HashtagDto>>;

public class GetPostHashtagsQueryHandler : IRequestHandler<GetPostHashtagsQuery, List<HashtagDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetPostHashtagsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<HashtagDto>> Handle(GetPostHashtagsQuery request, CancellationToken cancellationToken)
    {
        var postExists = await _context.Posts
            .AnyAsync(x => x.Id == request.PostId, cancellationToken);

        if (!postExists)
        {
            throw new NotFoundException(request.PostId.ToString(), nameof(Post));
        }

        return await _context.PostHashtags
            .AsNoTracking()
            .Where(x => x.PostId == request.PostId)
            .OrderBy(x => x.Hashtag.Name)
            .Select(x => x.Hashtag)
            .ProjectTo<HashtagDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
