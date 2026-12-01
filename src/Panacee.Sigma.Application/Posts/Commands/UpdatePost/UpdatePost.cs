using System.Text.Json;
using MediatR;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Hashtags.Commands.SyncPostHashtags;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Posts.Commands.UpdatePost;

public record UpdatePostCommand : IRequest
{
    public int Id { get; init; }
    public required string Content { get; init; }
    public string? Hashtags { get; init; }
    public string? Location { get; init; }
    public string? MediaUrl { get; init; }
}

public class UpdatePostCommandHandler : IRequestHandler<UpdatePostCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly ISender _sender;

    public UpdatePostCommandHandler(IApplicationDbContext context, IUser currentUser, ISender sender)
    {
        _context = context;
        _currentUser = currentUser;
        _sender = sender;
    }

    public async Task Handle(UpdatePostCommand request, CancellationToken cancellationToken)
    {
        var entity = await _context.Posts.FindAsync(new object[] { request.Id }, cancellationToken);

        if (entity == null)
        {
            throw new NotFoundException(nameof(Posts), request.Id.ToString());
        }

        if (entity.UserId != _currentUser.Id)
        {
            throw new ForbiddenAccessException();
        }

        var snapshotBefore = JsonSerializer.Serialize(
            new { entity.Content, entity.Hashtags, entity.Location, entity.MediaUrl });

        entity.Content = request.Content;
        if (request.Hashtags != null)
        {
            entity.Hashtags = string.IsNullOrWhiteSpace(request.Hashtags) ? null : request.Hashtags.Trim();
        }
        if (request.Location != null)
        {
            entity.Location = string.IsNullOrWhiteSpace(request.Location) ? null : request.Location.Trim();
        }
        if (request.MediaUrl != null) 
        {
            entity.MediaUrl = request.MediaUrl;
        }

        _context.PostEditHistories.Add(
            new PostEditHistory
            {
                PostId = entity.Id,
                EditorUserId = _currentUser.Id,
                SnapshotJson = snapshotBefore,
            });

        await _context.SaveChangesAsync(cancellationToken);

        var tagTokens = PostHashtagParsing.ExtractTags(entity.Hashtags, entity.Content);
        await _sender.Send(
            new SyncPostHashtagsCommand { PostId = entity.Id, Tags = tagTokens },
            cancellationToken);
    }
}
