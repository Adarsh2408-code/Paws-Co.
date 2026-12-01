using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.RolePermissions.Queries.GetRolePermissions;

[Authorize(Roles = "Admin")]
public record GetRolePermissionsQuery : IRequest<List<RolePermissionDto>>
{
    public string? RoleName { get; init; }
}

public class GetRolePermissionsQueryHandler : IRequestHandler<GetRolePermissionsQuery, List<RolePermissionDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IMapper _mapper;

    public GetRolePermissionsQueryHandler(IApplicationDbContext context, IMapper mapper)
    {
        _context = context;
        _mapper = mapper;
    }

    public async Task<List<RolePermissionDto>> Handle(GetRolePermissionsQuery request, CancellationToken cancellationToken)
    {
        var query = _context.RolePermissions
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(request.RoleName))
        {
            query = query.Where(x => x.RoleName == request.RoleName);
        }

        return await query
            .OrderBy(x => x.RoleName)
            .ThenBy(x => x.Permission)
            .ProjectTo<RolePermissionDto>(_mapper.ConfigurationProvider)
            .ToListAsync(cancellationToken);
    }
}
