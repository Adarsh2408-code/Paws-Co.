using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Connections.Queries;

public record GetConnectionCountQuery(string UserId) : IRequest<int>;

public class GetConnectionCountQueryHandler : IRequestHandler<GetConnectionCountQuery, int>
{
    private readonly IApplicationDbContext _context;

    public GetConnectionCountQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public Task<int> Handle(GetConnectionCountQuery request, CancellationToken cancellationToken) =>
        _context.ConnectionRequests
            .AsNoTracking()
            .CountAsync(r =>
                r.Status == ConnectionRequestStatus.Accepted &&
                (r.RequesterId == request.UserId || r.TargetUserId == request.UserId), cancellationToken);
}
