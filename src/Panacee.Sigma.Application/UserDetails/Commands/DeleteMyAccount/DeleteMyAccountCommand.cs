using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserDetails.Commands.DeleteMyAccount;

public record DeleteMyAccountCommand(string CurrentPassword) : IRequest;

public class DeleteMyAccountCommandHandler : IRequestHandler<DeleteMyAccountCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;

    public DeleteMyAccountCommandHandler(
        IApplicationDbContext context,
        IUser currentUser,
        IIdentityService identityService)
    {
        _context = context;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task Handle(DeleteMyAccountCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUser.Id;
        if (string.IsNullOrEmpty(userId))
            throw new UnauthorizedAccessException();

        if (!await _identityService.CheckPasswordAsync(userId, request.CurrentPassword))
            throw new ApiException("Invalid password.", "INVALID_PASSWORD", 400);

        await _context.UserFollows
            .Where(f => f.FollowerId == userId || f.FolloweeId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.FollowRequests
            .Where(r => r.RequesterId == userId || r.TargetUserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.SavedPostCollections
            .Where(s => s.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.Comments
            .Where(c => c.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.Posts
            .Where(p => p.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.CompanyMembers
            .Where(m => m.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.CompanyDetails
            .Where(c => c.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.Reports
            .Where(r => r.ReporterUserId == userId || r.ReviewedByUserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.AuditLogs
            .Where(a => a.ActorUserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.UserInterests
            .Where(i => i.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.UserPreferences
            .Where(p => p.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        await _context.UserSessions
            .Where(s => s.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        // Remove profile row before Identity user so a misconfigured DB FK cannot block user delete.
        await _context.UserDetails
            .Where(u => u.UserId == userId)
            .ExecuteDeleteAsync(cancellationToken);

        var deleteResult = await _identityService.DeleteUserAsync(userId);
        if (!deleteResult.Succeeded)
            throw new ApiException(string.Join(" ", deleteResult.Errors), "ACCOUNT_DELETE_FAILED", 400);
    }
}
