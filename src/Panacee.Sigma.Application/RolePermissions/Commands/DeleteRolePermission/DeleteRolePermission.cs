using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.RolePermissions.Commands.DeleteRolePermission;

[Authorize(Roles = "Admin")]
public record DeleteRolePermissionCommand(int Id) : IRequest;

public class DeleteRolePermissionCommandHandler : IRequestHandler<DeleteRolePermissionCommand>
{
    private readonly IApplicationDbContext _context;

    public DeleteRolePermissionCommandHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task Handle(DeleteRolePermissionCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.RolePermissions
            .FirstOrDefaultAsync(x => x.Id == request.Id, cancellationToken);

        Guard.Against.NotFound(request.Id, entity);

        _context.RolePermissions.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
