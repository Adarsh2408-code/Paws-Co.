using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Infrastructure.Data.Configurations;

public class PostConfiguration : IEntityTypeConfiguration<Post>
{
    public void Configure(EntityTypeBuilder<Post> builder)
    {
        builder.HasIndex(x => x.ClientPublishId).IsUnique().HasFilter("[ClientPublishId] IS NOT NULL");

        builder.HasMany(x => x.PostMedias)
            .WithOne(x => x.Post)
            .HasForeignKey(x => x.PostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.UserTags)
            .WithOne(x => x.Post)
            .HasForeignKey(x => x.PostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Collaborators)
            .WithOne(x => x.Post)
            .HasForeignKey(x => x.PostId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(x => x.CourseListing)
            .WithMany()
            .HasForeignKey(x => x.CourseListingId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
