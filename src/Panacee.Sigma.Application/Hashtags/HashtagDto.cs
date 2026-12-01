using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Application.Hashtags;

public class HashtagDto
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string NormalizedName { get; init; } = string.Empty;
    public int UsageCount { get; init; }

    private class Mapping : Profile
    {
        public Mapping()
        {
            CreateMap<Hashtag, HashtagDto>();
        }
    }
}
