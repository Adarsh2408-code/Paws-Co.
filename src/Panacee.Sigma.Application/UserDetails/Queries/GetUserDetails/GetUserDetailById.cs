using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;

namespace Panacee.Sigma.Application.UserDetails.Queries.GetUserDetailByUserId;

// 1. Updated: Query now takes a string UserId
public record GetUserDetailByUserIdQuery(string UserId) : IRequest<UserDetailDto?>;

// 2. Updated: Handler processes the string UserId
public class GetUserDetailByUserIdQueryHandler : IRequestHandler<GetUserDetailByUserIdQuery, UserDetailDto?>
{
    private readonly IApplicationDbContext _context;
    private readonly IIdentityService _identityService;

    public GetUserDetailByUserIdQueryHandler(
        IApplicationDbContext context,
        IIdentityService identityService)
    {
        _context = context;
        _identityService = identityService;
    }

    public async Task<UserDetailDto?> Handle(GetUserDetailByUserIdQuery request, CancellationToken cancellationToken)
    {
        var dto = await _context.UserDetails
            .AsNoTracking()
            // 3. Updated: Filtering by UserId instead of Id
            .Where(u => u.UserId == request.UserId)
            .Select(u => new UserDetailDto
            {
                Id = u.Id,
                UserId = u.UserId,
                UserName = u.UserName,
                FullName = u.FullName,
                location = u.location,
                DateOfBirth = u.DateOfBirth,
                Gender = u.Gender,
                JoinedDate = u.JoinedDate,
                Country = u.Country,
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
            .FirstOrDefaultAsync(cancellationToken);

        if (dto != null)
        {
            dto.Email = await _identityService.GetEmailAsync(dto.UserId);
        }

        return dto;
    }
}
