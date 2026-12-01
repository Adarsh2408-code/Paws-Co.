using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class FollowRequestConfiguration : IEntityTypeConfiguration<FollowRequest>
{
    public void Configure(EntityTypeBuilder<FollowRequest> builder)
    {
        builder.HasKey(e => e.Id);

        builder.ToTable("FollowRequests", t =>
            t.HasCheckConstraint("CK_FollowRequest_NotSelf", "[RequesterId] <> [TargetUserId]"));

        builder.HasIndex(e => new { e.RequesterId, e.TargetUserId }).IsUnique();

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(e => e.RequesterId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(e => e.TargetUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
