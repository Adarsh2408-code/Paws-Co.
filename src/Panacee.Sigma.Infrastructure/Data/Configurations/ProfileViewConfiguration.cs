using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class ProfileViewConfiguration : IEntityTypeConfiguration<ProfileView>
{
    public void Configure(EntityTypeBuilder<ProfileView> builder)
    {
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Id)
            .ValueGeneratedOnAdd();

        builder.HasIndex(x => new { x.ProfileUserId, x.ViewedUtc });
        builder.HasIndex(x => x.ViewerId);

        builder.ToTable("ProfileViews", t =>
            t.HasCheckConstraint("CK_ProfileView_NotSelf", "[ViewerId] <> [ProfileUserId]"));

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.ViewerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<ApplicationUser>()
            .WithMany()
            .HasForeignKey(x => x.ProfileUserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
