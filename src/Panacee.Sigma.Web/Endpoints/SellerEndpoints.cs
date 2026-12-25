using System.Text.Json;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Constants;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Web.Endpoints;

public class SellerProfileEndpoints : EndpointGroupBase
{
    public override string GroupName => "seller/profile";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(GetMySellerProfile, "");
        groupBuilder.MapPost(ApplySellerProfile, "");
    }

    public async Task<Results<Ok<SellerProfileDto>, NotFound, UnauthorizedHttpResult>> GetMySellerProfile(
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        var seller = await context.SellerProfiles
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == currentUser.Id, ct);

        if (seller is null)
            return TypedResults.NotFound();

        return TypedResults.Ok(ToDto(seller));
    }

    public async Task<Results<Created<SellerProfileDto>, BadRequest<string>, Conflict<string>, UnauthorizedHttpResult>> ApplySellerProfile(
        ApplySellerProfileRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
            return TypedResults.Unauthorized();

        if (string.IsNullOrWhiteSpace(request.StoreName) ||
            string.IsNullOrWhiteSpace(request.Pan) ||
            string.IsNullOrWhiteSpace(request.AddressLine1) ||
            string.IsNullOrWhiteSpace(request.City) ||
            string.IsNullOrWhiteSpace(request.State) ||
            string.IsNullOrWhiteSpace(request.Pincode))
        {
            return TypedResults.BadRequest("StoreName, PAN, and pickup address fields are required.");
        }

        var existing = await context.SellerProfiles
            .FirstOrDefaultAsync(s => s.UserId == currentUser.Id, ct);
        if (existing is not null)
            return TypedResults.Conflict("Seller profile already exists for this user.");

        var slugBase = Slugify(request.StoreName);
        var slug = $"{slugBase}-{Guid.NewGuid().ToString("N")[..6]}";

        var pickupAddress = new PickupAddressDto(
            0,
            request.AddressLabel?.Trim() ?? "Primary Warehouse",
            request.ContactName?.Trim() ?? request.StoreName.Trim(),
            request.Phone?.Trim() ?? string.Empty,
            request.AddressLine1.Trim(),
            request.AddressLine2?.Trim(),
            request.City.Trim(),
            request.State.Trim(),
            request.Pincode.Trim(),
            true);

        var seller = new SellerProfile
        {
            UserId = currentUser.Id,
            StoreName = request.StoreName.Trim(),
            Slug = slug,
            Pan = request.Pan.Trim().ToUpperInvariant(),
            Gstin = string.IsNullOrWhiteSpace(request.Gstin) ? null : request.Gstin.Trim().ToUpperInvariant(),
            PickupAddressJson = JsonSerializer.Serialize(pickupAddress),
            KycStatus = KycStatus.Submitted
        };

        context.SellerProfiles.Add(seller);
        await context.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/seller/profile", ToDto(seller));
    }

    internal static SellerProfileDto ToDto(SellerProfile s)
    {
        var addresses = new List<PickupAddressDto>();
        if (!string.IsNullOrWhiteSpace(s.PickupAddressJson) && s.PickupAddressJson != "{}")
        {
            try
            {
                var parsed = JsonSerializer.Deserialize<PickupAddressDto>(s.PickupAddressJson);
                if (parsed is not null)
                    addresses.Add(parsed);
            }
            catch (JsonException)
            {
                // Ignore malformed JSON snapshot
            }
        }

        return new SellerProfileDto(
            s.Id,
            s.UserId,
            s.StoreName,
            s.Slug,
            null,
            s.KycStatus.ToString(),
            null,
            s.KycStatus == KycStatus.Suspended,
            s.KycStatus == KycStatus.Approved,
            !string.IsNullOrEmpty(s.Pan) ? $"***{s.Pan[^Math.Min(4, s.Pan.Length)..]}" : null,
            !string.IsNullOrEmpty(s.Gstin) ? $"***{s.Gstin[^Math.Min(4, s.Gstin.Length)..]}" : null,
            0,
            0,
            addresses);
    }

    private static string Slugify(string value) =>
        string.Join("-", value.Trim().ToLowerInvariant()
            .Split(new[] { ' ', '_', '/', '\\' }, StringSplitOptions.RemoveEmptyEntries));
}

public class AdminSellersEndpoints : EndpointGroupBase
{
    public override string GroupName => "admin/sellers";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization(Policies.SellerApprove);
        groupBuilder.MapGet(ListSellers, "");
        groupBuilder.MapPost(ReviewSeller, "{id:int}/review");
    }

    public async Task<Ok<List<SellerProfileDto>>> ListSellers(
        KycStatus? status,
        IApplicationDbContext context,
        CancellationToken ct)
    {
        var query = context.SellerProfiles
            .AsNoTracking()
            .AsQueryable();

        if (status.HasValue)
            query = query.Where(s => s.KycStatus == status.Value);

        var sellers = await query
            .OrderByDescending(s => s.Id)
            .ToListAsync(ct);

        return TypedResults.Ok(sellers.Select(SellerProfileEndpoints.ToDto).ToList());
    }

    public async Task<Results<Ok<SellerProfileDto>, NotFound, BadRequest<string>>> ReviewSeller(
        int id,
        ReviewSellerRequest request,
        IApplicationDbContext context,
        IUser currentUser,
        CancellationToken ct)
    {
        var seller = await context.SellerProfiles
            .FirstOrDefaultAsync(s => s.Id == id, ct);

        if (seller is null)
            return TypedResults.NotFound();

        var action = request.Action?.Trim().ToLowerInvariant();
        if (action == "approve")
        {
            seller.KycStatus = KycStatus.Approved;
            seller.ApprovedAt = DateTimeOffset.UtcNow;
        }
        else if (action == "suspend")
        {
            seller.KycStatus = KycStatus.Suspended;
        }
        else if (action == "reject")
        {
            seller.KycStatus = KycStatus.Rejected;
        }
        else
        {
            return TypedResults.BadRequest("Action must be 'approve', 'reject', or 'suspend'.");
        }

        context.AuditLogs.Add(new AuditLog
        {
            ActorUserId = currentUser.Id,
            Action = $"SellerKyc.{action}",
            EntityType = nameof(SellerProfile),
            EntityId = seller.Id.ToString(),
            MetadataJson = $"{{\"reason\":\"{request.Reason?.Replace("\"", "'")}\"}}",
            Level = AuditLogLevel.Info,
            Source = "AdminSellersEndpoints"
        });

        await context.SaveChangesAsync(ct);

        return TypedResults.Ok(SellerProfileEndpoints.ToDto(seller));
    }
}

public record ApplySellerProfileRequest(
    string StoreName,
    string Pan,
    string? Gstin,
    string? Description,
    string? ContactName,
    string? Phone,
    string? Email,
    string? AddressLabel,
    string AddressLine1,
    string? AddressLine2,
    string City,
    string State,
    string Pincode);

public record ReviewSellerRequest(string Action, string? Reason = null);

public record PickupAddressDto(
    int Id,
    string Label,
    string ContactName,
    string Phone,
    string AddressLine1,
    string? AddressLine2,
    string City,
    string State,
    string Pincode,
    bool IsDefault);

public record SellerProfileDto(
    int Id,
    string UserId,
    string StoreName,
    string Slug,
    string? Description,
    string KycStatus,
    string? KycRejectionReason,
    bool IsSuspended,
    bool IsVerifiedBadge,
    string? PanMasked,
    string? GstinMasked,
    double AverageRating,
    int RatingCount,
    List<PickupAddressDto> PickupAddresses);
