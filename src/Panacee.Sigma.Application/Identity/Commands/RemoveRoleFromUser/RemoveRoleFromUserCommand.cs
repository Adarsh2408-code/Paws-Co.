using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Domain.Constants;

namespace Panacee.Sigma.Application.Identity.Commands.RemoveRoleFromUser;

[Authorize(Roles = Roles.Administrator)]
public record RemoveRoleFromUserCommand : IRequest<Result>
{
    public string UserId { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
}

public class RemoveRoleFromUserCommandHandler : IRequestHandler<RemoveRoleFromUserCommand, Result>
{
    private readonly IIdentityService _identityService;

    public RemoveRoleFromUserCommandHandler(IIdentityService identityService)
    {
        _identityService = identityService;
    }

    public async Task<Result> Handle(RemoveRoleFromUserCommand request, CancellationToken cancellationToken)
    {
        return await _identityService.RemoveFromRoleAsync(request.UserId, request.Role);
    }
}

public class RemoveRoleFromUserCommandValidator : AbstractValidator<RemoveRoleFromUserCommand>
{
    public RemoveRoleFromUserCommandValidator()
    {
        RuleFor(v => v.UserId).NotEmpty();
        RuleFor(v => v.Role).NotEmpty();
    }
}
