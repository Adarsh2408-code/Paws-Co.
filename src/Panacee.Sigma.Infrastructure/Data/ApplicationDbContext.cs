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

    public DbSet<ProfileView> ProfileViews => Set<ProfileView>();

    public DbSet<Report> Reports => Set<Report>();

    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    public DbSet<FeatureFlag> FeatureFlags => Set<FeatureFlag>();

    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();

    public DbSet<UserInterest> UserInterests => Set<UserInterest>();

    public DbSet<UserSession> UserSessions => Set<UserSession>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }
}
