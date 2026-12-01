using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;
using Panacee.Sigma.Domain.Constants;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserDetails.Queries.GetUserDetails;

/// <summary>Administrator-only full export. Prefer <see cref="SearchUsersQuery"/> for product flows.</summary>
[Authorize(Roles = Roles.Administrator)]
public record GetAllUserDetailsQuery : IRequest<List<UserDetailDto>>;

public class GetAllUserDetailsQueryHandler : IRequestHandler<GetAllUserDetailsQuery, List<UserDetailDto>>
{
    private readonly IApplicationDbContext _context;

    public GetAllUserDetailsQueryHandler(IApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<UserDetailDto>> Handle(GetAllUserDetailsQuery request, CancellationToken cancellationToken)
    {
        return await _context.UserDetails
            .AsNoTracking()
            .Select(u => new UserDetailDto
            {
                Id = u.Id,
                UserId = u.UserId,
                UserName = u.UserName,
                FullName = u.FullName,
                DateOfBirth = u.DateOfBirth,
                Gender = u.Gender,
                JoinedDate = u.JoinedDate,
                Country = u.Country,
                location = u.location,
                IpAddress = u.IpAddress,
                Bio = u.Bio,
                ProfileImage = u.ProfileImage,
                Title = u.Title,
                PlanType = u.PlanType,
                AccountType = u.AccountType,
                IsActive = u.IsActive,
                IsBan = u.IsBan,
                IsVerified = u.IsVerified,
                WebsiteUrl = u.WebsiteUrl,
                LinkedInUrl = u.LinkedInUrl,
                TwitterUrl = u.TwitterUrl,
                InstagramUrl = u.InstagramUrl,
            })
            .ToListAsync(cancellationToken);
    }
}
