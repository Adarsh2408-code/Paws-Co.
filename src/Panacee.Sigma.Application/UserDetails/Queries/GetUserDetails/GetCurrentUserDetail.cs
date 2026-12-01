using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.UserDetails.Queries.GetUserDetailByUserId; // Assuming you reuse the DTO from here, or adjust to match your structure
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;

// 1. The Query requires no parameters; it relies on the injected IUser
public record GetCurrentUserDetailQuery() : IRequest<UserDetailDto?>;

// 2. The Handler injects IUser to determine the current user's ID
public class GetCurrentUserDetailQueryHandler : IRequestHandler<GetCurrentUserDetailQuery, UserDetailDto?>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;

    public GetCurrentUserDetailQueryHandler(
        IApplicationDbContext context,
        IUser currentUser,
        IIdentityService identityService)
    {
        _context = context;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task<UserDetailDto?> Handle(GetCurrentUserDetailQuery request, CancellationToken cancellationToken)
    {
        // Guard against an unauthenticated user or missing ID claim
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            return null;
        }

        var dto = await _context.UserDetails
            .AsNoTracking()
            // Filter using the ID from the injected IUser service
            .Where(u => u.UserId == _currentUser.Id)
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
            .FirstOrDefaultAsync(cancellationToken);

        if (dto != null)
        {
            dto.Email = await _identityService.GetEmailAsync(dto.UserId);
        }

        return dto;
    }
}
