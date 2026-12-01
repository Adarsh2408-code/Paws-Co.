using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserDetails.Queries.GetUserDetails;

public record SearchUsersQuery(string Query, bool IncludeSeedResults = false) : IRequest<List<UserDetailDto>>;

public class SearchUsersQueryHandler : IRequestHandler<SearchUsersQuery, List<UserDetailDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public SearchUsersQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<UserDetailDto>> Handle(SearchUsersQuery request, CancellationToken cancellationToken)
    {
        var queryText = request.Query?.Trim() ?? string.Empty;
        var me = _currentUser.Id;

        if (queryText.Length < 2)
        {
            if (!request.IncludeSeedResults || queryText.Length > 0)
            {
                return new List<UserDetailDto>();
            }

            var seedQuery = _context.UserDetails
                .AsNoTracking()
                .Where(u => !string.IsNullOrWhiteSpace(u.UserName));

            if (!string.IsNullOrEmpty(me))
            {
                seedQuery = seedQuery.Where(u =>
                    !_context.UserBlocks.Any(b =>
                        (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                        (b.BlockerId == u.UserId && b.BlockedUserId == me)));
            }

            return await seedQuery
                .OrderBy(u => u.UserName)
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

        var qLower = queryText.ToLowerInvariant();
        var candidatesQuery = _context.UserDetails
            .AsNoTracking()
            .Where(u =>
                u.UserName.ToLower().Contains(qLower) ||
                u.FullName.ToLower().Contains(qLower));

        if (!string.IsNullOrEmpty(me))
        {
            candidatesQuery = candidatesQuery.Where(u =>
                !_context.UserBlocks.Any(b =>
                    (b.BlockerId == me && b.BlockedUserId == u.UserId) ||
                    (b.BlockerId == u.UserId && b.BlockedUserId == me)));
        }

        var candidates = await candidatesQuery
            .Take(80)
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

        static int Score(UserDetailDto u, string ql)
        {
            var un = u.UserName.ToLowerInvariant();
            var fn = u.FullName.ToLowerInvariant();
            if (un == ql)
            {
                return 0;
            }

            if (un.StartsWith(ql, StringComparison.Ordinal))
            {
                return 1;
            }

            if (fn.StartsWith(ql, StringComparison.Ordinal))
            {
                return 2;
            }

            return 3;
        }

        return candidates
            .OrderBy(u => Score(u, qLower))
            .ThenBy(u => u.UserName, StringComparer.OrdinalIgnoreCase)
            .Take(20)
            .ToList();
    }
}
