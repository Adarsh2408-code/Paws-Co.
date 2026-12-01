using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class UserSessionConfiguration : IEntityTypeConfiguration<UserSession>
{
    public void Configure(EntityTypeBuilder<UserSession> builder)
    {
        builder.HasKey(s => s.Id);

        builder.Property(s => s.UserId)
            .IsRequired()
            .HasMaxLength(450);

        builder.Property(s => s.ClientDeviceId)
            .HasMaxLength(128);

        builder.Property(s => s.DeviceLabel)
            .HasMaxLength(200);

        builder.Property(s => s.IpAddress)
            .HasMaxLength(45);

        builder.HasIndex(s => s.UserId);
        builder.HasIndex(s => new { s.UserId, s.ClientDeviceId });

        builder.HasOne<Panacee.Sigma.Infrastructure.Identity.ApplicationUser>()
            .WithMany()
            .HasForeignKey(s => s.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
