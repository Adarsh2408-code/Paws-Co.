namespace Panacee.Sigma.Domain.Entities;

public class Product : BaseAuditableEntity
{
    public required int SellerProfileId { get; set; }

    public required int CategoryId { get; set; }

    public int? BrandId { get; set; }

    public required string Title { get; set; }

    public required string Slug { get; set; }

    public string? Description { get; set; }

    public string? Species { get; set; }

    public string? LifeStage { get; set; }

    public string? BreedSize { get; set; }

    public string? DietaryTags { get; set; }

    public ProductStatus Status { get; set; } = ProductStatus.Draft;

    public long MinPricePaise { get; set; }

    public double AverageRating { get; set; }

    public int RatingCount { get; set; }

    public SellerProfile SellerProfile { get; set; } = null!;

    public Category Category { get; set; } = null!;

    public Brand? Brand { get; set; }

    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();

    public ICollection<ProductMedia> Media { get; set; } = new List<ProductMedia>();
}
