using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class UserMuteConfiguration : IEntityTypeConfiguration<UserMute>
{
    public void Configure(EntityTypeBuilder<UserMute> builder)
    {
        builder.HasKey(x => new { x.MuterId, x.MutedUserId });

        builder.ToTable("UserMutes", t =>
            t.HasCheckConstraint("CK_UserMute_NotSelf", "[MuterId] <> [MutedUserId]"));

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.MuterId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.MutedUserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
