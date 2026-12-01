using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyDetails.Queries.GetCurrentCompanyDetail;

public record GetCurrentCompanyDetailQuery() : IRequest<CompanyDetailDto?>;

public class GetCurrentCompanyDetailQueryHandler : IRequestHandler<GetCurrentCompanyDetailQuery, CompanyDetailDto?>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetCurrentCompanyDetailQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<CompanyDetailDto?> Handle(GetCurrentCompanyDetailQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            return null;

        return await _context.CompanyDetails
            .AsNoTracking()
            .Where(c => c.UserId == _currentUser.Id)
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
