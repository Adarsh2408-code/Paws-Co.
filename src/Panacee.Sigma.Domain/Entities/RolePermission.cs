namespace Panacee.Sigma.Domain.Entities;

public class RolePermission : BaseAuditableEntity
{
    public required string RoleName { get; set; }

    public required string Permission { get; set; }

    public string? Description { get; set; }

    public bool IsEnabled { get; set; } = true;
}
