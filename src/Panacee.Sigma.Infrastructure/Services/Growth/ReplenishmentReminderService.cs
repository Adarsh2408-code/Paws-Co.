using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Infrastructure.Services.Growth;

public sealed class ReplenishmentReminderService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ReplenishmentReminderService> _logger;
    private readonly TimeSpan _interval;

    public ReplenishmentReminderService(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<ReplenishmentReminderService> logger)
    {
        _scopeFactory = scopeFactory;
        _logger = logger;
        var minutes = configuration.GetValue<int?>("Replenishment:IntervalMinutes") ?? 60;
        _interval = TimeSpan.FromMinutes(Math.Max(1, minutes));
    }

    public static int EstimateConsumptionDays(int weightGrams, int quantity, PetProfile? pet)
    {
        var totalGrams = Math.Max(1, weightGrams) * Math.Max(1, quantity);
        var dailyGrams = pet is null
            ? 200 // sensible default for adult medium pet
            : pet.Species switch
            {
                PetSpecies.Dog => pet.BreedSize switch
                {
                    PetBreedSize.Toy => 90,
                    PetBreedSize.Small => 150,
                    PetBreedSize.Medium => 250,
                    PetBreedSize.Large => 400,
                    _ => 220
                },
                PetSpecies.Cat => 60,
                PetSpecies.Bird => 30,
                PetSpecies.Fish => 5,
                _ => 50
            };

        if (pet?.LifeStage == PetLifeStage.PuppyKitten)
        {
            dailyGrams = (int)Math.Round(dailyGrams * 1.2);
        }
        else if (pet?.LifeStage == PetLifeStage.Senior)
        {
            dailyGrams = (int)Math.Round(dailyGrams * 0.9);
        }

        return Math.Max(1, (int)Math.Ceiling((double)totalGrams / Math.Max(1, dailyGrams)));
    }

    public async Task<int> RunCycleAsync(CancellationToken ct = default)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<IApplicationDbContext>();
        var now = DateTimeOffset.UtcNow;

        var deliveredItems = await db.OrderItems
            .AsNoTracking()
            .Include(oi => oi.SubOrder)
                .ThenInclude(so => so.Order)
            .Include(oi => oi.Product)
                .ThenInclude(p => p.Category)
            .Include(oi => oi.ProductVariant)
            .Where(oi =>
                oi.SubOrder.Status == SubOrderStatus.Delivered &&
                oi.SubOrder.DeliveredAt != null &&
                oi.Product.Category.IsConsumable)
            .ToListAsync(ct);

        if (deliveredItems.Count == 0)
        {
            return 0;
        }

        var buyerIds = deliveredItems.Select(i => i.SubOrder.Order.BuyerUserId).Distinct().ToList();
        var pets = await db.PetProfiles
            .AsNoTracking()
            .Where(p => buyerIds.Contains(p.UserId))
            .ToListAsync(ct);

        var existingKeys = (await db.OutboxEvents
            .AsNoTracking()
            .Where(e => e.EventType == "ReplenishmentDue")
            .Select(e => e.PayloadJson)
            .ToListAsync(ct))
            .ToHashSet(StringComparer.Ordinal);

        var created = 0;
        foreach (var item in deliveredItems)
        {
            var buyerId = item.SubOrder.Order.BuyerUserId;
            var deliveredAt = item.SubOrder.DeliveredAt!.Value;
            var pet = pets.FirstOrDefault(p => p.UserId == buyerId && p.Species == item.Product.Species);
            var days = EstimateConsumptionDays(item.ProductVariant.WeightGrams, item.Quantity, pet);
            var recommendedDate = deliveredAt.AddDays(days);

            // Only emit when within 3 days of due date (or overdue)
            if (recommendedDate > now.AddDays(3))
            {
                continue;
            }

            var dedupeKey = $"{buyerId}:{item.ProductVariantId}:{item.SubOrderId}";
            if (existingKeys.Any(p => p.Contains(dedupeKey, StringComparison.Ordinal)))
            {
                continue;
            }

            var payload = JsonSerializer.Serialize(new
            {
                dedupeKey,
                buyerUserId = buyerId,
                petName = pet?.Name,
                productId = item.ProductId,
                productTitle = item.ProductTitleSnapshot,
                variantId = item.ProductVariantId,
                variantLabel = item.VariantLabelSnapshot,
                recommendedReorderDate = recommendedDate
            });

            db.OutboxEvents.Add(new OutboxEvent
            {
                EventType = "ReplenishmentDue",
                PayloadJson = payload,
                Status = OutboxEventStatus.Pending,
                NextAttemptAt = now
            });
            existingKeys.Add(payload);
            created++;
        }

        if (created > 0)
        {
            await db.SaveChangesAsync(ct);
        }

        return created;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var emitted = await RunCycleAsync(stoppingToken);
                if (emitted > 0)
                {
                    _logger.LogInformation("Emitted {Count} ReplenishmentDue outbox events.", emitted);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Replenishment reminder cycle failed.");
            }

            await Task.Delay(_interval, stoppingToken);
        }
    }
}
