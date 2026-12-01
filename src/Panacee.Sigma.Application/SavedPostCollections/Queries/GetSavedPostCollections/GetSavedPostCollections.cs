using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using AutoMapper;
using AutoMapper.QueryableExtensions;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.SavedPostCollections.Queries.GetSavedPostCollections;

public record GetSavedPostCollectionsQuery : IRequest<List<SavedPostCollectionDto>>
{
    public string? CollectionName { get; init; }
}

public class GetSavedPostCollectionsQueryHandler : IRequestHandler<GetSavedPostCollectionsQuery, List<SavedPostCollectionDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;
    private readonly IUser _user;

    public GetSavedPostCollectionsQueryHandler(IApplicationDbContext context, IMapper mapper, IUser user)
    {
        _context = context;
        _mapper = mapper;
        _user = user;
    }

    public async Task<List<SavedPostCollectionDto>> Handle(GetSavedPostCollectionsQuery request, CancellationToken cancellationToken)
    {
        var query = _context.SavedPostCollections
            .AsNoTracking()
            .Include(x => x.SavedPost)
            .Where(x => x.UserId == _user.Id);

        if (!string.IsNullOrWhiteSpace(request.CollectionName))
        {
            query = query.Where(x => x.CollectionName == request.CollectionName);
        }

        return await query
            .ProjectTo<SavedPostCollectionDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
