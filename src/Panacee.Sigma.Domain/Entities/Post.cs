using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class Post : BaseAuditableEntity
{
    public required string UserId { get; set; }
    
    public required string Content { get; set; }

    public string? Hashtags { get; set; }

    public string? Location { get; set; }
    
    public string? MediaUrl { get; set; }

    public PostType PostType { get; set; } = PostType.Post;

    public string? AltText { get; set; }

    public string? ContentWarning { get; set; }

    public string? CategoryKey { get; set; }

    public PostVisibility Visibility { get; set; } = PostVisibility.Public;

    public bool IsDraft { get; set; }

    public DateTimeOffset? ScheduledForUtc { get; set; }

    public DateTimeOffset? PinnedAt { get; set; }

    /// <summary>Denormalized view count (incremented on unique viewer).</summary>
    public int ViewCount { get; set; }

    /// <summary>Optional idempotency key for publish (per user).</summary>
    public Guid? ClientPublishId { get; set; }

    public int? ProductListingId { get; set; }

    public int? ServiceOfferingId { get; set; }

    public int? CourseListingId { get; set; }

    public Course? CourseListing { get; set; }

    public ICollection<Comment> Comments { get; set; } = new List<Comment>();

    public ICollection<StoriesTable> StoriesTables { get; set; } = new List<StoriesTable>();

    public ICollection<PostHashtag> PostHashtags { get; set; } = new List<PostHashtag>();

    public ICollection<PostMedia> PostMedias { get; set; } = new List<PostMedia>();

    public ICollection<PostUserTag> UserTags { get; set; } = new List<PostUserTag>();

    public ICollection<PostCollaborator> Collaborators { get; set; } = new List<PostCollaborator>();

    public ICollection<PostLike> Likes { get; set; } = new List<PostLike>();

    public int LikesCount { get; set; }
}
