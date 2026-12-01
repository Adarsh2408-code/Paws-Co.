using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;
using AppValidationException = Panacee.Sigma.Application.Common.Exceptions.ValidationException;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Posts;
using Panacee.Sigma.Application.Hashtags.Commands.SyncPostHashtags;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Posts.Commands.CreatePost;

public record CreatePostMediaItem
{
    public required string MediaUrl { get; init; }

    public int SortOrder { get; init; }

    /// <summary>1 = image, 2 = video</summary>
    public int MediaKind { get; init; } = 1;

    public string? ThumbnailUrl { get; init; }
}

public record CreatePostCommand : IRequest<int>
{
    public required string Content { get; init; }
    public string? Hashtags { get; init; }
    public string? Location { get; init; }
    public string? MediaUrl { get; init; }

    public PostType postType { get; init; } = PostType.Post;

    public Guid? ClientPublishId { get; init; }

    public bool IsDraft { get; init; }

    public DateTimeOffset? ScheduledForUtc { get; init; }

    public PostVisibility Visibility { get; init; } = PostVisibility.Public;

    public IReadOnlyList<CreatePostMediaItem>? Medias { get; init; }

    public int? ProductListingId { get; init; }

    public int? ServiceOfferingId { get; init; }

    public int? CourseListingId { get; init; }
}

public class CreatePostCommandHandler : IRequestHandler<CreatePostCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly ISender _sender;

    public CreatePostCommandHandler(IApplicationDbContext context, IUser currentUser, ISender sender)
    {
        _context = context;
        _currentUser = currentUser;
        _sender = sender;
    }

    public async Task<int> Handle(CreatePostCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        if (request.postType == PostType.Course)
        {
            if (request.CourseListingId is null or <= 0)
            {
                throw new AppValidationException(new[]
                {
                    new ValidationFailure(nameof(request.CourseListingId), "Course posts require a valid courseListingId."),
                });
            }

            var course = await _context.Courses.AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == request.CourseListingId.Value, cancellationToken);
            if (course is null)
            {
                throw new AppValidationException(new[]
                {
                    new ValidationFailure(nameof(request.CourseListingId), "Course not found."),
                });
            }

            if (course.CreatorUserId != _currentUser.Id)
            {
                throw new ForbiddenAccessException();
            }

            if (course.Status != CourseStatus.Published)
            {
                throw new AppValidationException(new[]
                {
                    new ValidationFailure(nameof(request.CourseListingId), "Only published courses can be linked to a post."),
                });
            }
        }

        if (request.ClientPublishId is { } cid)
        {
            var existing = await _context.Posts
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    p => p.UserId == _currentUser.Id && p.ClientPublishId == cid,
                    cancellationToken);
            if (existing != null)
            {
                return existing.Id;
            }
        }

        var entity = new Post
        {
            UserId = _currentUser.Id,
            Content = request.Content,
            Hashtags = string.IsNullOrWhiteSpace(request.Hashtags) ? null : request.Hashtags.Trim(),
            Location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim(),
            MediaUrl = request.MediaUrl,
            PostType = request.postType,
            ClientPublishId = request.ClientPublishId,
            IsDraft = request.IsDraft,
            ScheduledForUtc = request.ScheduledForUtc,
            Visibility = request.Visibility,
            ProductListingId = request.ProductListingId,
            ServiceOfferingId = request.ServiceOfferingId,
            CourseListingId = request.CourseListingId,
        };

        _context.Posts.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        if (request.Medias is { Count: > 0 })
        {
            var sorted = request.Medias.OrderBy(m => m.SortOrder).ToList();
            for (var i = 0; i < sorted.Count; i++)
            {
                var m = sorted[i];
                _context.PostMedias.Add(
                    new PostMedia
                    {
                        PostId = entity.Id,
                        MediaUrl = m.MediaUrl,
                        SortOrder = m.SortOrder != 0 ? m.SortOrder : i,
                        MediaKind = m.MediaKind,
                        ThumbnailUrl = m.ThumbnailUrl,
                    });
            }

            await _context.SaveChangesAsync(cancellationToken);
        }

        if (request.postType == PostType.Learning)
        {
            _context.StoriesTables.Add(
                new StoriesTable
                {
                    PostId = entity.Id,
                    ViewersId = "[]",
                    Replies = 0,
                    Reaction = "[]",
                    Expiration = entity.Created.AddHours(24),
                });

            await _context.SaveChangesAsync(cancellationToken);
        }

        var tagTokens = PostHashtagParsing.ExtractTags(entity.Hashtags, entity.Content);
        if (tagTokens.Count > 0)
        {
            await _sender.Send(
                new SyncPostHashtagsCommand { PostId = entity.Id, Tags = tagTokens },
                cancellationToken);
        }

        return entity.Id;
    }
}
