using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<UserDetail> UserDetails { get; }

    DbSet<CompanyDetail> CompanyDetails { get; }
    DbSet<CompanyMember> CompanyMembers { get; }

    DbSet<ProfileView> ProfileViews { get; }

    DbSet<Report> Reports { get; }

    DbSet<RolePermission> RolePermissions { get; }

    DbSet<FeatureFlag> FeatureFlags { get; }

    DbSet<AuditLog> AuditLogs { get; }

    DbSet<UserPreference> UserPreferences { get; }

    DbSet<UserInterest> UserInterests { get; }

    DbSet<UserSession> UserSessions { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
