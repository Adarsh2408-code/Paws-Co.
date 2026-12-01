using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class UserDetailConfiguration : IEntityTypeConfiguration<UserDetail>
{
    public void Configure(EntityTypeBuilder<UserDetail> builder)
    {
        builder.HasIndex(u => u.UserId)
            .IsUnique();

        builder.HasIndex(u => u.UserName)
            .IsUnique();

        builder.Property(u => u.UserId)
            .IsRequired();

        builder.Property(u => u.Country)
            .HasMaxLength(100);

        builder.Property(u => u.IpAddress)
            .HasMaxLength(45);

        builder.Property(u => u.Bio)
            .HasMaxLength(2000);

        builder.Property(u => u.ProfileImage)
            .HasMaxLength(2048);

        builder.Property(u => u.Title)
            .HasMaxLength(200);

        builder.Property(u => u.WebsiteUrl)
            .HasMaxLength(500);

        builder.Property(u => u.LinkedInUrl)
            .HasMaxLength(500);

        builder.Property(u => u.TwitterUrl)
            .HasMaxLength(500);

        builder.Property(u => u.InstagramUrl)
            .HasMaxLength(500);

        builder.Property(u => u.AccountType)
            .HasDefaultValue(AccountType.User);

        builder.Property(u => u.IsVerified)
            .HasDefaultValue(false);

        builder.HasOne<Panacee.Sigma.Infrastructure.Identity.ApplicationUser>()
            .WithOne()
            .HasForeignKey<UserDetail>(u => u.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
