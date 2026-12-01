using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.CompanyDetails.Queries.GetCurrentCompanyDetail;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyDetails.Queries.GetCompanyDetailByUserId;

public record GetCompanyDetailByUserIdQuery(string UserId) : IRequest<CompanyDetailDto?>;

public class GetCompanyDetailByUserIdQueryHandler : IRequestHandler<GetCompanyDetailByUserIdQuery, CompanyDetailDto?>
{
    private readonly IApplicationDbContext _context;

    public GetCompanyDetailByUserIdQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<CompanyDetailDto?> Handle(GetCompanyDetailByUserIdQuery request, CancellationToken cancellationToken)
    {
        return await _context.CompanyDetails
            .AsNoTracking()
            .Where(c => c.UserId == request.UserId)
            .Select(c => new CompanyDetailDto
            {
                Id = c.Id,
                UserId = c.UserId,
                UserName = c.UserName,
                CompanyName = c.CompanyName,
                LegalName = c.LegalName,
                RegistrationNumber = c.RegistrationNumber,
                FoundedDate = c.FoundedDate,
                BusinessType = c.BusinessType,
                Industry = c.Industry,
                Country = c.Country,
                Location = c.Location,
                BusinessAddress = c.BusinessAddress,
                ContactEmail = c.ContactEmail,
                ContactPhone = c.ContactPhone,
                WebsiteUrl = c.WebsiteUrl,
                Bio = c.Bio,
                LogoUrl = c.LogoUrl,
                JoinedDate = c.JoinedDate,
                IpAddress = c.IpAddress,
                PlanType = c.PlanType,
                IsVerified = c.IsVerified,
                IsActive = c.IsActive,
                IsBan = c.IsBan
            })
            .FirstOrDefaultAsync(cancellationToken);
    }
}
