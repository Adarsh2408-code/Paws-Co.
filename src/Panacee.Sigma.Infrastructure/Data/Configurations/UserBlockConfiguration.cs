using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class UserBlockConfiguration : IEntityTypeConfiguration<UserBlock>
{
    public void Configure(EntityTypeBuilder<UserBlock> builder)
    {
        builder.HasKey(x => new { x.BlockerId, x.BlockedUserId });

        builder.ToTable("UserBlocks", t =>
            t.HasCheckConstraint("CK_UserBlock_NotSelf", "[BlockerId] <> [BlockedUserId]"));

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.BlockerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.BlockedUserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
