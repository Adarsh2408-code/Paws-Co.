using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Domain.Constants;

namespace Panacee.Sigma.Application.Identity.Commands.UpdateUserRoles;

[Authorize(Roles = Roles.Administrator)]
public record UpdateUserRolesCommand : IRequest<Result>
{
    public string UserId { get; init; } = string.Empty;
    public IEnumerable<string> RoleNames { get; init; } = new List<string>();
}

public class UpdateUserRolesCommandHandler : IRequestHandler<UpdateUserRolesCommand, Result>
{
    private readonly IIdentityService _identityService;

    public UpdateUserRolesCommandHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<Result> Handle(UpdateUserRolesCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.UpdateUserRolesAsync(request.UserId, request.RoleNames);
    }
}

public class UpdateUserRolesCommandValidator : AbstractValidator<UpdateUserRolesCommand>
{
    public UpdateUserRolesCommandValidator()
    {
        RuleFor(v => v.UserId).NotEmpty();
        RuleFor(v => v.RoleNames).NotNull();
    }
}
