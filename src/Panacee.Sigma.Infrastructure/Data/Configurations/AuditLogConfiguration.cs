using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.Property(x => x.ActorUserId)
            .HasMaxLength(450);

        builder.Property(x => x.Action)
            .IsRequired()
            .HasMaxLength(180);

        builder.Property(x => x.EntityType)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(x => x.EntityId)
            .HasMaxLength(100);

        builder.Property(x => x.Source)
            .HasMaxLength(120);

        builder.HasIndex(x => x.ActorUserId);
        builder.HasIndex(x => x.EntityType);
        builder.HasIndex(x => x.Level);
    }
}
