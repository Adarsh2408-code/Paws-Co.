using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record GetFollowingCountQuery(string UserId) : IRequest<int>;

public class GetFollowingCountQueryHandler : IRequestHandler<GetFollowingCountQuery, int>
{
    private readonly IApplicationDbContext _context;

    public GetFollowingCountQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> Handle(GetFollowingCountQuery request, CancellationToken cancellationToken)
    {
        return await _context.UserFollows
            .CountAsync(f => f.FollowerId == request.UserId, cancellationToken);
    }
}
