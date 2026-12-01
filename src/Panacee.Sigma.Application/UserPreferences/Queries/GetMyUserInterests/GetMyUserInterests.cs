using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserPreferences.Queries.GetMyUserInterests;

public record GetMyUserInterestsQuery : IRequest<IReadOnlyList<string>>;

public class GetMyUserInterestsQueryHandler : IRequestHandler<GetMyUserInterestsQuery, IReadOnlyList<string>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetMyUserInterestsQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<string>> Handle(GetMyUserInterestsQuery request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        return await _context.UserInterests
            .AsNoTracking()
            .Where(i => i.UserId == _currentUser.Id)
            .OrderBy(i => i.InterestKey)
            .Select(i => i.InterestKey)
            .ToListAsync(cancellationToken);
    }
}
