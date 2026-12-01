using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.Identity.Queries.GetUserRoles;

public record GetUserRolesQuery : IRequest<IList<string>>
{
    public string UserId { get; init; } = string.Empty;
}

public class GetUserRolesQueryHandler : IRequestHandler<GetUserRolesQuery, IList<string>>
{
    private readonly IIdentityService _identityService;
    private readonly IUser _currentUser;

    public GetUserRolesQueryHandler(IIdentityService identityService, IUser currentUser)
    {
        _identityService = identityService;
        _currentUser = currentUser;
    }

    public async Task<IList<string>> Handle(GetUserRolesQuery request, CancellationToken cancellationToken)
    {
        string currnetUserId;
        if (_currentUser.Id is not null)
        {
            currnetUserId = _currentUser.Id;
        }
        else
        {
            currnetUserId = request.UserId;
        }
        return await _identityService.GetRolesAsync(currnetUserId);
    }
}
