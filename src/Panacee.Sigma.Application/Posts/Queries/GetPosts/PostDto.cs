using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.Posts.Queries.GetPosts;

public class PostDto
{
    public int Id { get; init; }
    public required string UserId { get; init; }
    public string? UserName { get; init; }
    public required string Content { get; init; }
    public string? Hashtags { get; init; }
    public string? Location { get; init; }
    public string? MediaUrl { get; init; }
    public PostType PostType { get; init; }
    public DateTimeOffset Created { get; init; }

    public int CommentCount { get; init; }
    public int LikesCount { get; init; }
    public int ViewCount { get; init; }
    public string? UserProfileImage { get; init; }

    public string? AltText { get; init; }

    public string? ContentWarning { get; init; }

    public string? CategoryKey { get; init; }

    public Panacee.Sigma.Domain.Enums.PostVisibility Visibility { get; init; }

    public List<PostMediaDto> Medias { get; init; } = new();

    public DateTimeOffset? PinnedAt { get; init; }

    public bool IsDraft { get; init; }

    public int? ProductListingId { get; init; }

    public int? ServiceOfferingId { get; init; }

    public int? CourseListingId { get; init; }

    public PostCourseSummaryDto? Course { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<Post, PostDto>()
                .ForMember(d => d.UserName, opt => opt.Ignore())
                .ForMember(d => d.CommentCount, opt => opt.Ignore())
                .ForMember(d => d.UserProfileImage, opt => opt.Ignore());
        }
    }
}
