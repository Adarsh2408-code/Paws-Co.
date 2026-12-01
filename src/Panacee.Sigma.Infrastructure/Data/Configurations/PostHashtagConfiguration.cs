using Panacee.Sigma.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class PostHashtagConfiguration : IEntityTypeConfiguration<PostHashtag>
{
    public void Configure(EntityTypeBuilder<PostHashtag> builder)
    {
        builder.HasIndex(x => new { x.PostId, x.HashtagId })
            .IsUnique();

        builder.HasOne(x => x.Post)
            .WithMany(x => x.PostHashtags)
            .HasForeignKey(x => x.PostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.Hashtag)
            .WithMany(x => x.PostHashtags)
            .HasForeignKey(x => x.HashtagId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
