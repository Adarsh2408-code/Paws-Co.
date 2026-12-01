using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;

namespace Panacee.Sigma.Application.Posts.Queries.GetPostCollaborators;

public record PostCollaboratorDto
{
    public required string UserId { get; init; }

    public int Status { get; init; }
}

public record GetPostCollaboratorsQuery(int PostId) : IRequest<List<PostCollaboratorDto>>;

public class GetPostCollaboratorsQueryHandler : IRequestHandler<GetPostCollaboratorsQuery, List<PostCollaboratorDto>>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public GetPostCollaboratorsQueryHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<List<PostCollaboratorDto>> Handle(GetPostCollaboratorsQuery request, CancellationToken cancellationToken)
    {
        var currentUserId = _currentUser.Id;
        var now = DateTimeOffset.UtcNow;

        var canView = await _context.Posts
            .AsNoTracking()
            .Where(p => p.Id == request.PostId)
            .Where(p =>
                p.UserId == currentUserId ||
                (!p.IsDraft && (p.ScheduledForUtc == null || p.ScheduledForUtc <= now)))
            .AnyAsync(cancellationToken);

        if (!canView)
        {
            return new List<PostCollaboratorDto>();
        }

        return await _context.PostCollaborators
            .AsNoTracking()
            .Where(c => c.PostId == request.PostId)
            .OrderBy(c => c.UserId)
            .Select(c => new PostCollaboratorDto { UserId = c.UserId, Status = c.Status })
            .ToListAsync(cancellationToken);
    }
}
