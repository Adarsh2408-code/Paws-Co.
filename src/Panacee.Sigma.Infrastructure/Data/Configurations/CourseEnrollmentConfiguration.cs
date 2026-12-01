using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class CourseEnrollmentConfiguration : IEntityTypeConfiguration<CourseEnrollment>
{
    public void Configure(EntityTypeBuilder<CourseEnrollment> builder)
    {
        builder.Property(x => x.UserId).HasMaxLength(450).IsRequired();

        builder.HasIndex(x => new { x.CourseId, x.UserId }).IsUnique();
        builder.HasIndex(x => x.UserId);
    }
}
