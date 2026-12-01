using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyMembers.Queries;

public record GetCompanyMembersQuery(int CompanyDetailId) : IRequest<List<CompanyMemberDto>>;

public class GetCompanyMembersQueryHandler : IRequestHandler<GetCompanyMembersQuery, List<CompanyMemberDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetCompanyMembersQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<CompanyMemberDto>> Handle(GetCompanyMembersQuery request, CancellationToken cancellationToken)
    {
        var me = _currentUser.Id;
        if (string.IsNullOrWhiteSpace(me))
            throw new UnauthorizedAccessException();

        var company = await _context.CompanyDetails
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.CompanyDetailId, cancellationToken);
        if (company is null)
            throw new ApiException("Company not found.", "COMPANY_NOT_FOUND", 404);

        if (!string.Equals(company.UserId, me, StringComparison.Ordinal))
            throw new ApiException("Forbidden.", "FORBIDDEN", 403);

        return await _context.CompanyMembers
            .AsNoTracking()
            .Where(x => x.CompanyDetailId == request.CompanyDetailId)
            .OrderBy(x => x.Role)
            .ThenBy(x => x.UserId)
            .Select(x => new CompanyMemberDto
            {
                Id = x.Id,
                CompanyDetailId = x.CompanyDetailId,
                UserId = x.UserId,
                Role = x.Role,
                Title = x.Title,
                JoinedAt = x.JoinedAt,
                IsActive = x.IsActive
            })
            .ToListAsync(cancellationToken);
    }
}
