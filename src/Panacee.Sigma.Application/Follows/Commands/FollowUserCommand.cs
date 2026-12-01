using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Application.Common.Social;
using Panacee.Sigma.Application.Follows.Models;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.Follows.Commands;

public record FollowUserCommand(string FolloweeId) : IRequest<FollowUserResult>;

public class FollowUserCommandHandler : IRequestHandler<FollowUserCommand, FollowUserResult>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUserService;
    private readonly INotificationQueueService _notifications;

    public FollowUserCommandHandler(
        IApplicationDbContext context,
        IUser currentUserService,
        INotificationQueueService notifications)
    {
        _context = context;
        _currentUserService = currentUserService;
        _notifications = notifications;
    }

    public async Task<FollowUserResult> Handle(FollowUserCommand request, CancellationToken cancellationToken)
    {
        var followerId = _currentUserService.Id;

        if (string.IsNullOrEmpty(followerId))
        {
            throw new UnauthorizedAccessException();
        }

        var followeeId = request.FolloweeId.Trim();
        if (followerId == followeeId)
        {
            throw new InvalidOperationException("You cannot follow yourself.");
        }

        if (await SocialGraph.IsEitherBlockedAsync(_context, followerId, followeeId, cancellationToken))
        {
            throw new InvalidOperationException("You cannot follow this user.");
        }

        var alreadyFollowing = await _context.UserFollows
            .AnyAsync(f => f.FollowerId == followerId && f.FolloweeId == followeeId, cancellationToken);
        if (alreadyFollowing)
        {
            return FollowUserResult.Following();
        }

        var pending = await _context.FollowRequests
            .FirstOrDefaultAsync(
                f => f.RequesterId == followerId && f.TargetUserId == followeeId,
                cancellationToken);
        if (pending != null)
        {
            return FollowUserResult.Pending(pending.Id);
        }

        var row = new FollowRequest
        {
            RequesterId = followerId,
            TargetUserId = followeeId,
            CreatedUtc = DateTime.UtcNow
        };
        _context.FollowRequests.Add(row);
        await _context.SaveChangesAsync(cancellationToken);

        var requester = await _context.UserDetails
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.UserId == followerId, cancellationToken);
        var label = requester is null
            ? "Someone"
            : (!string.IsNullOrWhiteSpace(requester.UserName) ? requester.UserName : requester.FullName);

        await _notifications.PublishAsync(
            new NotificationMessageDto
            {
                Message = $"{label} wants to follow you",
                Url = $"/app/profile?userId={Uri.EscapeDataString(followerId)}&followRequestId={row.Id}",
                SenderId = followerId,
                ReceiverId = followeeId
            },
            cancellationToken);

        return FollowUserResult.Queued(row.Id);
    }
}
