using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Hashtags.Commands.SyncPostHashtags;

[Authorize]
public record SyncPostHashtagsCommand : IRequest<List<HashtagDto>>
{
    public int PostId { get; init; }
    public List<string> Tags { get; init; } = [];
}

public class SyncPostHashtagsCommandHandler : IRequestHandler<SyncPostHashtagsCommand, List<HashtagDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly IMapper _mapper;

    public SyncPostHashtagsCommandHandler(IApplicationDbContext context, IUser currentUser, IMapper mapper)
    {
        _context = context;
        _currentUser = currentUser;
        _mapper = mapper;
    }

    public async Task<List<HashtagDto>> Handle(SyncPostHashtagsCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var post = await _context.Posts
            .FirstOrDefaultAsync(x => x.Id == request.PostId, cancellationToken);

        Guard.Against.NotFound(request.PostId, post);

        var isPrivileged = _currentUser.Roles?.Any(r => r == "Admin" || r == "Moderator") ?? false;
        if (post.UserId != _currentUser.Id && !isPrivileged)
        {
            throw new UnauthorizedAccessException();
        }

        var normalizedTags = request.Tags
            .Select(NormalizeTag)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct()
            .Take(40)
            .ToList();

        var existingLinks = await _context.PostHashtags
            .Include(x => x.Hashtag)
            .Where(x => x.PostId == request.PostId)
            .ToListAsync(cancellationToken);

        var existingByTag = existingLinks.ToDictionary(x => x.Hashtag.NormalizedName, x => x);
        var normalizedSet = normalizedTags.ToHashSet();

        foreach (var stale in existingLinks.Where(x => !normalizedSet.Contains(x.Hashtag.NormalizedName)))
        {
            stale.Hashtag.UsageCount = Math.Max(0, stale.Hashtag.UsageCount - 1);
            _context.PostHashtags.Remove(stale);
        }

        var missingTags = normalizedTags
            .Where(x => !existingByTag.ContainsKey(x))
            .ToList();

        if (missingTags.Count > 0)
        {
            var existingHashtags = await _context.Hashtags
                .Where(x => missingTags.Contains(x.NormalizedName))
                .ToListAsync(cancellationToken);

            var hashtagMap = existingHashtags.ToDictionary(x => x.NormalizedName, x => x);

            foreach (var tag in missingTags)
            {
                if (!hashtagMap.TryGetValue(tag, out var hashtag))
                {
                    hashtag = new Hashtag
                    {
                        Name = tag,
                        NormalizedName = tag,
                        UsageCount = 0
                    };
                    _context.Hashtags.Add(hashtag);
                    hashtagMap[tag] = hashtag;
                }

                hashtag.UsageCount += 1;
                _context.PostHashtags.Add(new PostHashtag
                {
                    PostId = request.PostId,
                    Hashtag = hashtag
                });
            }
        }

        await _context.SaveChangesAsync(cancellationToken);

        var hashtags = await _context.PostHashtags
            .AsNoTracking()
            .Where(x => x.PostId == request.PostId)
            .Select(x => x.Hashtag)
            .OrderBy(x => x.Name)
            .ToListAsync(cancellationToken);

        return hashtags
            .Select(x => _mapper.Map<HashtagDto>(x))
            .ToList();
    }

    private static string NormalizeTag(string tag)
    {
        var trimmed = tag.Trim();
        if (trimmed.StartsWith('#'))
        {
            trimmed = trimmed[1..];
        }

        return trimmed.ToLowerInvariant();
    }
}

public class SyncPostHashtagsCommandValidator : AbstractValidator<SyncPostHashtagsCommand>
{
    public SyncPostHashtagsCommandValidator()
    {
        RuleFor(x => x.PostId).GreaterThan(0);
        RuleForEach(x => x.Tags)
            .MaximumLength(100);
    }
}
