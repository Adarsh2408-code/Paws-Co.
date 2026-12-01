using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class ConnectionRequestConfiguration : IEntityTypeConfiguration<ConnectionRequest>
{
    public void Configure(EntityTypeBuilder<ConnectionRequest> builder)
    {
        builder.HasKey(x => x.Id);

        builder.HasIndex(x => new { x.RequesterId, x.TargetUserId })
            .IsUnique();

        builder.HasIndex(x => x.TargetUserId);
        builder.HasIndex(x => new { x.Status, x.TargetUserId });

        builder.ToTable("ConnectionRequests", t =>
            t.HasCheckConstraint("CK_ConnectionRequest_NotSelf", "[RequesterId] <> [TargetUserId]"));

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.RequesterId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.TargetUserId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
