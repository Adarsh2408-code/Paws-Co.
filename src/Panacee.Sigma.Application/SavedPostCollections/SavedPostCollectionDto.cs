using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.SavedPostCollections;

public class SavedPostCollectionDto
{
    public int Id { get; init; }

    public string? UserId { get; init; }

    public int SavedPostId { get; init; }

    public string? CollectionName { get; init; }

    public Panacee.Sigma.Application.Posts.Queries.GetPosts.PostDto? SavedPost { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<SavedPostCollection, SavedPostCollectionDto>();
        }
    }
}
