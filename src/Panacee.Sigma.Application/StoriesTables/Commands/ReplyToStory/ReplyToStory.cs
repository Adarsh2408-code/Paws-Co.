using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Text.Json;

namespace Panacee.Sigma.Application.StoriesTables.Commands.ReplyToStory;

public record ReplyToStoryCommand : IRequest
{
    public int StoryId { get; init; }
    public string Message { get; init; } = string.Empty;
}

public class ReplyToStoryCommandHandler : IRequestHandler<ReplyToStoryCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly IEjabberdService _ejabberdService;
    private readonly ILogger<ReplyToStoryCommandHandler> _logger;

    public ReplyToStoryCommandHandler(
        IApplicationDbContext context,
        IUser currentUser,
        IEjabberdService ejabberdService,
        ILogger<ReplyToStoryCommandHandler> logger)
    {
        _context = context;
        _currentUser = currentUser;
        _ejabberdService = ejabberdService;
        _logger = logger;
    }

    public async Task Handle(ReplyToStoryCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var story = await _context.StoriesTables
            .Include(s => s.Post)
            .FirstOrDefaultAsync(s => s.Id == request.StoryId, cancellationToken);

        if (story == null)
        {
            throw new NotFoundException(request.StoryId.ToString(), nameof(StoriesTable));
        }

        if (story.Expiration <= DateTimeOffset.UtcNow)
        {
            throw new NotFoundException(request.StoryId.ToString(), nameof(StoriesTable));
        }

        // Story owner can receive replies, viewers can send replies.
        var replies = StoriesTableJson.ParseReplies(story.Reaction);
        replies.Add(new StoryReplyData
        {
            UserId = _currentUser.Id,
            Message = request.Message.Trim(),
            CreatedAt = DateTimeOffset.UtcNow,
        });

        story.Replies = replies.Count;
        story.Reaction = StoriesTableJson.SerializeReplies(replies);

        // A replier is also a viewer.
        var viewers = StoriesTableJson.ParseViewerIds(story.ViewersId);
        if (story.Post.UserId != _currentUser.Id && !viewers.Contains(_currentUser.Id))
        {
            viewers.Add(_currentUser.Id);
            story.ViewersId = StoriesTableJson.SerializeViewerIds(viewers);
        }

        await _context.SaveChangesAsync(cancellationToken);

        await TrySendStoryReplyChatMessage(story, request.Message, cancellationToken);
    }

    private async Task TrySendStoryReplyChatMessage(StoriesTable story, string replyMessage, CancellationToken cancellationToken)
    {
        try
        {
            var replierProfile = await _context.UserDetails.AsNoTracking()
                .Where(u => u.UserId == _currentUser.Id)
                .Select(u => new { u.Id, u.UserId, u.UserName })
                .FirstOrDefaultAsync(cancellationToken);

            var ownerProfile = await _context.UserDetails.AsNoTracking()
                .Where(u => u.UserId == story.Post.UserId)
                .Select(u => new { u.Id, u.UserId, u.UserName })
                .FirstOrDefaultAsync(cancellationToken);

            var fromProfileId = replierProfile?.Id ?? 0;
            var toProfileId = ownerProfile?.Id ?? 0;

            // Chat/inbox in frontend is keyed by profileId; enforce this for sender identity.
            if (fromProfileId <= 0 || toProfileId <= 0 || fromProfileId == toProfileId)
            {
                _logger.LogWarning(
                    "Story reply chat skipped due to missing/invalid profile ids. storyId={StoryId}, fromProfileId={FromProfileId}, toProfileId={ToProfileId}",
                    story.Id,
                    fromProfileId,
                    toProfileId);
                return;
            }

            var fromUser = fromProfileId.ToString();
            var toCandidates = BuildEjabberdUsernameCandidates(
                toProfileId,
                ownerProfile?.UserId,
                ownerProfile?.UserName,
                story.Post.UserId);

            var textBody = $"Story reply: {replyMessage.Trim()}";
            var storyCaption = string.IsNullOrWhiteSpace(story.Post.Content) ? null : $"Story: {story.Post.Content}";
            var imageBody = string.IsNullOrWhiteSpace(story.Post.MediaUrl) ? null : $"[IMAGE]{story.Post.MediaUrl}";
            var statusWire = BuildStoryReplyWireMessage(
                replierName: replierProfile?.UserName ?? "User",
                storyCaption: story.Post.Content,
                storyMediaUrl: story.Post.MediaUrl,
                replyText: replyMessage);

            var delivered = false;
            foreach (var to in toCandidates)
            {
                if (string.Equals(fromUser, to, StringComparison.OrdinalIgnoreCase))
                {
                    continue;
                }

                // Best-effort mutual roster setup helps message routing in some Ejabberd setups.
                try
                {
                    await _ejabberdService.AddRosterItemAsync(fromUser, to, nickname: ownerProfile?.UserName ?? to);
                    await _ejabberdService.AddRosterItemAsync(to, fromUser, nickname: replierProfile?.UserName ?? fromUser);
                }
                catch
                {
                    // ignore roster failures; continue send attempt
                }

                // Preferred: single template wire body consumed by chat UI.
                var ok = await _ejabberdService.SendMessageAsync(fromUser, to, "chat", statusWire);

                // Fallback for older clients: plain sequence.
                if (!ok && !string.IsNullOrWhiteSpace(imageBody))
                {
                    ok = await _ejabberdService.SendMessageAsync(fromUser, to, "chat", imageBody);
                }
                if (!ok)
                {
                    ok = await _ejabberdService.SendMessageAsync(fromUser, to, "chat", textBody);
                }
                if (!ok && !string.IsNullOrWhiteSpace(storyCaption))
                {
                    ok = await _ejabberdService.SendMessageAsync(fromUser, to, "chat", storyCaption);
                }

                if (ok)
                {
                    delivered = true;
                    _logger.LogInformation("Story reply chat delivered. storyId={StoryId}, from={From}, to={To}", story.Id, fromUser, to);
                    break;
                }
            }

            if (!delivered)
            {
                _logger.LogWarning("Story reply chat could not be delivered. storyId={StoryId}", story.Id);
            }
        }
        catch (Exception ex)
        {
            // Do not fail story reply API if chat fan-out fails.
            _logger.LogWarning(ex, "Story reply chat fan-out failed for story {StoryId}", story.Id);
        }
    }

    private static string BuildStoryReplyWireMessage(string replierName, string? storyCaption, string? storyMediaUrl, string replyText)
    {
        var payload = new
        {
            v = 1,
            t = "status",
            u = (replierName ?? "User").Trim(),
            c = (storyCaption ?? string.Empty).Trim(),
            m = (storyMediaUrl ?? string.Empty).Trim(),
            r = replyText.Trim(),
        };

        return "[STORY_REPLY]" + JsonSerializer.Serialize(payload);
    }

    private static List<string> BuildEjabberdUsernameCandidates(int? profileId, string? identityUserId, string? appUserName, string? fallbackUserId)
    {
        var candidates = new List<string>();

        if (profileId is > 0)
        {
            candidates.Add(profileId.Value.ToString());
        }

        if (!string.IsNullOrWhiteSpace(identityUserId))
        {
            candidates.Add(identityUserId!);
        }

        if (!string.IsNullOrWhiteSpace(appUserName))
        {
            candidates.Add(appUserName!);
        }

        if (!string.IsNullOrWhiteSpace(fallbackUserId))
        {
            candidates.Add(fallbackUserId!);
        }

        return candidates
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}
