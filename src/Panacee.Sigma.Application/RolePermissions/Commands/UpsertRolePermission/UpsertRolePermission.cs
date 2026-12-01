using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.RolePermissions.Commands.UpsertRolePermission;

[Authorize(Roles = "Admin")]
public record UpsertRolePermissionCommand : IRequest<int>
{
    public required string RoleName { get; init; }
    public required string Permission { get; init; }
    public string? Description { get; init; }
    public bool IsEnabled { get; init; } = true;
}

public class UpsertRolePermissionCommandHandler : IRequestHandler<UpsertRolePermissionCommand, int>
{
    private readonly IApplicationDbContext _context;

    public UpsertRolePermissionCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> Handle(UpsertRolePermissionCommand request, CancellationToken cancellationToken)
    {
        var roleName = request.RoleName.Trim();
        var permission = request.Permission.Trim();

        var entity = await _context.RolePermissions
            .FirstOrDefaultAsync(
                x => x.RoleName == roleName && x.Permission == permission,
                cancellationToken);

        if (entity is null)
        {
            entity = new RolePermission
            {
                RoleName = roleName,
                Permission = permission,
                Description = request.Description?.Trim(),
                IsEnabled = request.IsEnabled
            };

            _context.RolePermissions.Add(entity);
        }
        else
        {
            entity.Description = request.Description?.Trim();
            entity.IsEnabled = request.IsEnabled;
        }

        await _context.SaveChangesAsync(cancellationToken);
        return entity.Id;
    }
}

public class UpsertRolePermissionCommandValidator : AbstractValidator<UpsertRolePermissionCommand>
{
    public UpsertRolePermissionCommandValidator()
    {
        RuleFor(x => x.RoleName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Permission).NotEmpty().MaximumLength(180);
        RuleFor(x => x.Description).MaximumLength(400);
    }
}
