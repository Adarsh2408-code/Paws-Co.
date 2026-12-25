using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class UserAddress : BaseAuditableEntity
{
    public string UserId { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string RecipientName { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Line1 { get; set; } = string.Empty;
    public string? Line2 { get; set; }
    public string City { get; set; } = string.Empty;
    public string State { get; set; } = string.Empty;
    public string Pincode { get; set; } = string.Empty;
    public bool IsDefault { get; set; }
}

public class PetProfile : BaseAuditableEntity
{
    public string UserId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public PetSpecies Species { get; set; }
    public PetBreedSize BreedSize { get; set; }
    public PetLifeStage LifeStage { get; set; }
    public string? Breed { get; set; }
    public int? WeightGrams { get; set; }
    public string? DietaryTagsCsv { get; set; }
    public DateOnly? BirthDate { get; set; }
}

public class WishlistItem : BaseAuditableEntity
{
    public string UserId { get; set; } = string.Empty;
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
}
