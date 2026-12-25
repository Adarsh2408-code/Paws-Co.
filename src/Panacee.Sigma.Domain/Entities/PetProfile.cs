namespace Panacee.Sigma.Domain.Entities;

public class PetProfile : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public required string Name { get; set; }

    public required string Species { get; set; }

    public string? Breed { get; set; }

    public int? AgeMonths { get; set; }

    public int? WeightGrams { get; set; }

    public string? LifeStage { get; set; }

    public string? Notes { get; set; }
}
