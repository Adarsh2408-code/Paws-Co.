using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.StoriesTables;
using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.StoriesTables.Commands.CreateStoriesTable;

public record CreateStoriesTableCommand : IRequest<StoriesTableDto>
{
    public int PostId { get; init; }
    public string? ViewersId { get; init; }
    public int Replies { get; init; }
    public string? Reaction { get; init; }
    public DateTimeOffset Expiration { get; init; }
}

public class CreateStoriesTableCommandHandler : IRequestHandler<CreateStoriesTableCommand, StoriesTableDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public CreateStoriesTableCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<StoriesTableDto> Handle(CreateStoriesTableCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var post = await _context.Posts.FindAsync(new object[] { request.PostId }, cancellationToken);
        if (post == null)
        {
            throw new NotFoundException(request.PostId.ToString(), nameof(Post));
        }

        if (post.UserId != _currentUser.Id)
        {
            throw new UnauthorizedAccessException();
        }

        var entity = new StoriesTable
        {
            PostId = request.PostId,
            ViewersId = string.IsNullOrWhiteSpace(request.ViewersId) ? "[]" : request.ViewersId,
            Replies = request.Replies,
            Reaction = string.IsNullOrWhiteSpace(request.Reaction) ? "[]" : request.Reaction,
            Expiration = request.Expiration,
        };

        _context.StoriesTables.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        var user = await _context.UserDetails.AsNoTracking()
            .FirstOrDefaultAsync(u => u.UserId == post.UserId, cancellationToken);

        return new StoriesTableDto
        {
            Id = entity.Id,
            PostId = entity.PostId,
            AuthorUserId = post.UserId,
            AuthorUserName = user?.UserName ?? post.UserId,
            AuthorProfileImage = user?.ProfileImage,
            MediaUrl = post.MediaUrl,
            Content = post.Content,
            ViewersId = entity.ViewersId,
            Replies = entity.Replies,
            Reaction = entity.Reaction,
            ViewerCount = 0,
            IsOwner = true,
            HasViewed = false,
            Expiration = entity.Expiration,
            Created = entity.Created,
        };
    }
}
