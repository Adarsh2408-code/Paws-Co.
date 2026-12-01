using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class CompanyMemberConfiguration : IEntityTypeConfiguration<CompanyMember>
{
    public void Configure(EntityTypeBuilder<CompanyMember> builder)
    {
        builder.ToTable("CompanyMembers");

        builder.Property(x => x.UserId).IsRequired().HasMaxLength(450);
        builder.Property(x => x.Role).IsRequired().HasMaxLength(100);
        builder.Property(x => x.Title).HasMaxLength(200);

        builder.HasIndex(x => new { x.CompanyDetailId, x.UserId }).IsUnique();
        builder.HasIndex(x => x.UserId);
        builder.HasIndex(x => x.CompanyDetailId);

        builder.HasOne(x => x.CompanyDetail)
            .WithMany(x => x.Members)
            .HasForeignKey(x => x.CompanyDetailId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
