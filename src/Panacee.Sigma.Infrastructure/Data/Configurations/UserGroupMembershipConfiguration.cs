using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class UserGroupMembershipConfiguration : IEntityTypeConfiguration<UserGroupMembership>
{
    public void Configure(EntityTypeBuilder<UserGroupMembership> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.UserId)
            .IsRequired()
            .HasMaxLength(450);

        builder.Property(x => x.RoomJid)
            .IsRequired()
            .HasMaxLength(320);

        builder.Property(x => x.RoomName)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(x => x.GroupName)
            .HasMaxLength(200);

        builder.HasIndex(x => x.UserId);
        builder.HasIndex(x => new { x.UserId, x.RoomJid })
            .IsUnique();

        builder.HasOne<Panacee.Sigma.Infrastructure.Identity.ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<UserDetail>()
            .WithMany()
            .HasForeignKey(x => x.UserDetailId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
