using NUnit.Framework;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Infrastructure.Services.Growth;
using Shouldly;

namespace Panacee.Sigma.Application.UnitTests.Growth;

public class ReplenishmentReminderTests
{
    [Test]
    public void ShouldEstimateConsumptionDaysWithoutPetProfile()
    {
        var days = ReplenishmentReminderService.EstimateConsumptionDays(weightGrams: 1200, quantity: 1, pet: null);
        days.ShouldBe(6); // 1200 / 200g per day
    }

    [Test]
    public void ShouldEstimateConsumptionDaysUsingPetProfileSpeciesSizeAndStage()
    {
        var cat = new PetProfile
        {
            Name = "Milo",
            Species = PetSpecies.Cat,
            BreedSize = PetBreedSize.Small,
            LifeStage = PetLifeStage.Adult
        };

        var days = ReplenishmentReminderService.EstimateConsumptionDays(weightGrams: 1200, quantity: 1, pet: cat);
        days.ShouldBe(20); // 1200 / 60g per day
    }

    [Test]
    public void ShouldScaleConsumptionForPuppyKittenAndSenior()
    {
        var puppy = new PetProfile
        {
            Species = PetSpecies.Dog,
            BreedSize = PetBreedSize.Medium,
            LifeStage = PetLifeStage.PuppyKitten
        };
        var senior = new PetProfile
        {
            Species = PetSpecies.Dog,
            BreedSize = PetBreedSize.Medium,
            LifeStage = PetLifeStage.Senior
        };

        var puppyDays = ReplenishmentReminderService.EstimateConsumptionDays(3000, 1, puppy);
        var seniorDays = ReplenishmentReminderService.EstimateConsumptionDays(3000, 1, senior);

        puppyDays.ShouldBeLessThan(seniorDays);
    }
}
