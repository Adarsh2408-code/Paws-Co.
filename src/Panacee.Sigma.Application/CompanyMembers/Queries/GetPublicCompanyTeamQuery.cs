using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyMembers.Queries;

public record GetPublicCompanyTeamQuery(int CompanyDetailId) : IRequest<List<CompanyTeamMemberPublicDto>>;

public class GetPublicCompanyTeamQueryHandler : IRequestHandler<GetPublicCompanyTeamQuery, List<CompanyTeamMemberPublicDto>>
{
    private readonly IApplicationDbContext _context;

    public GetPublicCompanyTeamQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<CompanyTeamMemberPublicDto>> Handle(GetPublicCompanyTeamQuery request, CancellationToken cancellationToken)
    {
        var companyOk = await _context.CompanyDetails
            .AsNoTracking()
            .AnyAsync(c => c.Id == request.CompanyDetailId && c.IsActive && !c.IsBan, cancellationToken);

        if (!companyOk)
            return [];

        return await (
                from m in _context.CompanyMembers.AsNoTracking()
                join u in _context.UserDetails.AsNoTracking() on m.UserId equals u.UserId
                where m.CompanyDetailId == request.CompanyDetailId && m.IsActive && u.IsActive && !u.IsBan
                orderby m.Role, u.UserName
                select new CompanyTeamMemberPublicDto
                {
                    UserId = u.UserId,
                    UserName = u.UserName,
                    FullName = u.FullName,
                    ProfileImage = u.ProfileImage,
                    Role = m.Role,
                    Title = m.Title
                })
            .ToListAsync(cancellationToken);
    }
}
