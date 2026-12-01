using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<UserDetail> UserDetails { get; }

    DbSet<CompanyDetail> CompanyDetails { get; }
    DbSet<CompanyMember> CompanyMembers { get; }

    DbSet<Post> Posts { get; }

    DbSet<PostLike> PostLikes { get; }

    DbSet<PostMedia> PostMedias { get; }

    DbSet<PostUserTag> PostUserTags { get; }

    DbSet<PostView> PostViews { get; }

    DbSet<PostCollaborator> PostCollaborators { get; }

    DbSet<PostEditHistory> PostEditHistories { get; }

    DbSet<Comment> Comments { get; }

    DbSet<CommentLike> CommentLikes { get; }

    DbSet<UserFollow> UserFollows { get; }

    DbSet<FollowRequest> FollowRequests { get; }

    DbSet<ConnectionRequest> ConnectionRequests { get; }

    DbSet<UserBlock> UserBlocks { get; }

    DbSet<UserMute> UserMutes { get; }

    DbSet<ProfileView> ProfileViews { get; }

    DbSet<StoriesTable> StoriesTables { get; }

    DbSet<SavedPostCollection> SavedPostCollections { get; }

    DbSet<Report> Reports { get; }

    DbSet<RolePermission> RolePermissions { get; }

    DbSet<Hashtag> Hashtags { get; }

    DbSet<PostHashtag> PostHashtags { get; }

    DbSet<AuditLog> AuditLogs { get; }

    DbSet<UserPreference> UserPreferences { get; }

    DbSet<UserInterest> UserInterests { get; }

    DbSet<UserSession> UserSessions { get; }

    DbSet<UserGroupMembership> UserGroupMemberships { get; }

    DbSet<Course> Courses { get; }

    DbSet<CourseUserView> CourseUserViews { get; }

    DbSet<Lesson> Lessons { get; }

    DbSet<CourseEnrollment> CourseEnrollments { get; }

    DbSet<LessonProgress> LessonProgresses { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
