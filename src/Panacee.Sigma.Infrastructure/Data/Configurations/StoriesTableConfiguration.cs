using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class StoriesTableConfiguration : IEntityTypeConfiguration<StoriesTable>
{
    public void Configure(EntityTypeBuilder<StoriesTable> builder)
    {
        builder.ToTable("StoriesTable");

        builder.Property(s => s.ViewersId)
            .HasMaxLength(8000);

        builder.Property(s => s.Reaction)
            .HasMaxLength(8000);

        builder.HasIndex(s => s.PostId);

        builder.HasOne(s => s.Post)
            .WithMany(p => p.StoriesTables)
            .HasForeignKey(s => s.PostId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
