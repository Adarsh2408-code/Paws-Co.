using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;

namespace Panacee.Sigma.Application.Auth.Commands;

public record ChangePasswordCommand(string CurrentPassword, string NewPassword) : IRequest;

public class ChangePasswordCommandHandler : IRequestHandler<ChangePasswordCommand>
{
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;

    public ChangePasswordCommandHandler(IUser currentUser, IIdentityService identityService)
    {
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task Handle(ChangePasswordCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUser.Id;
        if (string.IsNullOrEmpty(userId))
            throw new UnauthorizedAccessException();

        var result = await _identityService.ChangePasswordAsync(
            userId,
            request.CurrentPassword.Trim(),
            request.NewPassword.Trim());
        if (!result.Succeeded)
            throw new ApiException(string.Join(" ", result.Errors), "CHANGE_PASSWORD_FAILED", 400);
    }
}
