using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class Product : BaseAuditableEntity
{
    public int SellerProfileId { get; set; }
    public SellerProfile SellerProfile { get; set; } = null!;
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
    public int? BrandId { get; set; }
    public Brand? Brand { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public PetSpecies Species { get; set; }
    public PetLifeStage LifeStage { get; set; } = PetLifeStage.AllStages;
    public PetBreedSize BreedSize { get; set; } = PetBreedSize.AllSizes;
    public string? DietaryTagsCsv { get; set; }
    public ProductStatus Status { get; set; } = ProductStatus.Draft;

    public long MinPricePaise { get; set; }
    public decimal AverageRating { get; set; }
    public int ReviewCount { get; set; }

    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
    public ICollection<ProductMedia> Media { get; set; } = new List<ProductMedia>();
    public ICollection<ProductReview> Reviews { get; set; } = new List<ProductReview>();
}
