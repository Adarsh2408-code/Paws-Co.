using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class SavedPostCollectionConfiguration : IEntityTypeConfiguration<SavedPostCollection>
{
    public void Configure(EntityTypeBuilder<SavedPostCollection> builder)
    {
        builder.HasOne(x => x.SavedPost)
            .WithMany()
            .HasForeignKey(x => x.SavedPostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Property(x => x.UserId)
            .IsRequired();
            
        builder.Property(x => x.CollectionName)
            .HasMaxLength(200);
    }
}
