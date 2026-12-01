using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Queries;

public record GetFollowerCountQuery(string UserId) : IRequest<int>;

public class GetFollowerCountQueryHandler : IRequestHandler<GetFollowerCountQuery, int>
{
    private readonly IApplicationDbContext _context;

    public GetFollowerCountQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> Handle(GetFollowerCountQuery request, CancellationToken cancellationToken)
    {
        return await _context.UserFollows
            .CountAsync(f => f.FolloweeId == request.UserId, cancellationToken);
    }
}
