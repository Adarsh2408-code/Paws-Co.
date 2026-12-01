using System.Reflection;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Infrastructure.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>, IApplicationDbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<UserDetail> UserDetails => Set<UserDetail>();

    public DbSet<CompanyDetail> CompanyDetails => Set<CompanyDetail>();
    public DbSet<CompanyMember> CompanyMembers => Set<CompanyMember>();

    public DbSet<Post> Posts => Set<Post>();

    public DbSet<PostLike> PostLikes => Set<PostLike>();

    public DbSet<PostMedia> PostMedias => Set<PostMedia>();

    public DbSet<PostUserTag> PostUserTags => Set<PostUserTag>();

    public DbSet<PostView> PostViews => Set<PostView>();

    public DbSet<PostCollaborator> PostCollaborators => Set<PostCollaborator>();

    public DbSet<PostEditHistory> PostEditHistories => Set<PostEditHistory>();

    public DbSet<Comment> Comments => Set<Comment>();

    public DbSet<CommentLike> CommentLikes => Set<CommentLike>();

    public DbSet<UserFollow> UserFollows => Set<UserFollow>();

    public DbSet<FollowRequest> FollowRequests => Set<FollowRequest>();

    public DbSet<ConnectionRequest> ConnectionRequests => Set<ConnectionRequest>();

    public DbSet<UserBlock> UserBlocks => Set<UserBlock>();

    public DbSet<UserMute> UserMutes => Set<UserMute>();

    public DbSet<ProfileView> ProfileViews => Set<ProfileView>();

    public DbSet<StoriesTable> StoriesTables => Set<StoriesTable>();

    public DbSet<SavedPostCollection> SavedPostCollections => Set<SavedPostCollection>();

    public DbSet<Report> Reports => Set<Report>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    public DbSet<Hashtag> Hashtags => Set<Hashtag>();

    public DbSet<PostHashtag> PostHashtags => Set<PostHashtag>();

    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();

    public DbSet<UserInterest> UserInterests => Set<UserInterest>();

    public DbSet<UserSession> UserSessions => Set<UserSession>();

    public DbSet<UserGroupMembership> UserGroupMemberships => Set<UserGroupMembership>();

    public DbSet<Course> Courses => Set<Course>();

    public DbSet<CourseUserView> CourseUserViews => Set<CourseUserView>();

    public DbSet<Lesson> Lessons => Set<Lesson>();

    public DbSet<CourseEnrollment> CourseEnrollments => Set<CourseEnrollment>();

    public DbSet<LessonProgress> LessonProgresses => Set<LessonProgress>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }
}
