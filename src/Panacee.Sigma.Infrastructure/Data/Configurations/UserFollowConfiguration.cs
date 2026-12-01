using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class UserFollowConfiguration : IEntityTypeConfiguration<UserFollow>
{
    public void Configure(EntityTypeBuilder<UserFollow> builder)
    {
        builder.HasKey(uf => new { uf.FollowerId, uf.FolloweeId });

        // Ensure we don't follow ourselves (SQL Server / SQLite compatible for EnsureCreated + SQL migrations)
        builder.ToTable("UserFollows", t => t.HasCheckConstraint("CK_UserFollow_NotSelf", "[FollowerId] <> [FolloweeId]"));

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(uf => uf.FollowerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(uf => uf.FolloweeId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
