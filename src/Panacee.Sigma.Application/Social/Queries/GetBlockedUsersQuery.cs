using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Connections;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Social.Queries;

public record GetBlockedUsersQuery : IRequest<List<ProfileListItemDto>>;

public class GetBlockedUsersQueryHandler : IRequestHandler<GetBlockedUsersQuery, List<ProfileListItemDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _user;

    public GetBlockedUsersQueryHandler(IApplicationDbContext context, IUser user)
    {
        _context = context;
        _user = user;
    }

    public async Task<List<ProfileListItemDto>> Handle(GetBlockedUsersQuery request, CancellationToken cancellationToken)
    {
        var me = _user.Id;
        if (string.IsNullOrEmpty(me))
            throw new UnauthorizedAccessException();

        var ids = await _context.UserBlocks
            .AsNoTracking()
            .Where(b => b.BlockerId == me)
            .Select(b => b.BlockedUserId)
            .ToListAsync(cancellationToken);

        return await _context.UserDetails
            .AsNoTracking()
            .Where(u => ids.Contains(u.UserId))
            .OrderBy(u => u.UserName)
            .Select(u => new ProfileListItemDto
            {
                UserId = u.UserId,
                UserName = u.UserName,
                FullName = u.FullName,
                ProfileImage = u.ProfileImage,
                AccountType = u.AccountType,
                IsVerified = u.IsVerified
            })
            .ToListAsync(cancellationToken);
    }
}
