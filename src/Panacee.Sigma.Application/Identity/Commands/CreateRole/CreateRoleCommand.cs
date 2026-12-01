using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Domain.Constants;

namespace Panacee.Sigma.Application.Identity.Commands.CreateRole;

[Authorize(Roles = Roles.Administrator)]
public record CreateRoleCommand : IRequest<Result>
{
    public string RoleName { get; init; } = string.Empty;
}

public class CreateRoleCommandHandler : IRequestHandler<CreateRoleCommand, Result>
{
    private readonly IIdentityService _identityService;

    public CreateRoleCommandHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<Result> Handle(CreateRoleCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.CreateRoleAsync(request.RoleName);
    }
}

public class CreateRoleCommandValidator : AbstractValidator<CreateRoleCommand>
{
    public CreateRoleCommandValidator()
    {
        RuleFor(v => v.RoleName).NotEmpty().MaximumLength(100);
    }
}
