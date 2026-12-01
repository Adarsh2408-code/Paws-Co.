using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyMembers.Queries;

public record GetEmploymentByUserQuery(string UserId) : IRequest<List<UserEmploymentDto>>;

public class GetEmploymentByUserQueryHandler : IRequestHandler<GetEmploymentByUserQuery, List<UserEmploymentDto>>
{
    private readonly IApplicationDbContext _context;

    public GetEmploymentByUserQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<UserEmploymentDto>> Handle(GetEmploymentByUserQuery request, CancellationToken cancellationToken)
    {
        return await _context.CompanyMembers
            .AsNoTracking()
            .Where(m => m.UserId == request.UserId && m.IsActive)
            .Join(
                _context.CompanyDetails.AsNoTracking(),
                m => m.CompanyDetailId,
                c => c.Id,
                (m, c) => new UserEmploymentDto
                {
                    CompanyDetailId = c.Id,
                    CompanyName = c.CompanyName,
                    CompanyLogoUrl = c.LogoUrl,
                    Role = m.Role,
                    Title = m.Title,
                    IsActive = m.IsActive
                })
            .OrderBy(x => x.CompanyName)
            .ToListAsync(cancellationToken);
    }
}
