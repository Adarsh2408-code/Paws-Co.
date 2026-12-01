using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class CourseUserViewConfiguration : IEntityTypeConfiguration<CourseUserView>
{
    public void Configure(EntityTypeBuilder<CourseUserView> builder)
    {
        builder.HasKey(x => new { x.CourseId, x.UserId });

        builder.Property(x => x.UserId)
            .IsRequired()
            .HasMaxLength(450);

        builder.Property(x => x.FirstViewedUtc).IsRequired();

        builder.HasIndex(x => x.UserId);

        builder.HasOne(x => x.Course)
            .WithMany()
            .HasForeignKey(x => x.CourseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
