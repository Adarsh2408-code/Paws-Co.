using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.RolePermissions;

public class RolePermissionDto
{
    public int Id { get; init; }
    public string RoleName { get; init; } = string.Empty;
    public string Permission { get; init; } = string.Empty;
    public string? Description { get; init; }
    public bool IsEnabled { get; init; }
    public DateTimeOffset Created { get; init; }
    public DateTimeOffset LastModified { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<RolePermission, RolePermissionDto>();
        }
    }
}
