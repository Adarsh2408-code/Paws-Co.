using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserPreferences.Commands.ReplaceMyUserInterests;

public record ReplaceMyUserInterestsCommand(IReadOnlyList<string> InterestKeys) : IRequest<IReadOnlyList<string>>;

public class ReplaceMyUserInterestsCommandHandler : IRequestHandler<ReplaceMyUserInterestsCommand, IReadOnlyList<string>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public ReplaceMyUserInterestsCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<string>> Handle(ReplaceMyUserInterestsCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        var userId = _currentUser.Id;

        await _context.UserInterests
            .Where(i => i.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        var distinct = request.InterestKeys
            .Select(k => k.Trim())
            .Where(k => k.Length > 0)
            .Distinct(StringComparer.Ordinal)
            .ToList();

        foreach (var key in distinct)
        {
            _context.UserInterests.Add(new UserInterest
            {
                UserId = userId,
                InterestKey = key,
            });
        }

        await _context.SaveChangesAsync(cancellationToken);

        return distinct.OrderBy(k => k).ToList();
    }
}
