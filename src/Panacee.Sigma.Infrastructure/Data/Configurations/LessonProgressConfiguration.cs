using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class LessonProgressConfiguration : IEntityTypeConfiguration<LessonProgress>
{
    public void Configure(EntityTypeBuilder<LessonProgress> builder)
    {
        builder.Property(x => x.UserId).HasMaxLength(450).IsRequired();

        builder.HasIndex(x => new { x.LessonId, x.UserId }).IsUnique();
        builder.HasIndex(x => x.UserId);
    }
}
