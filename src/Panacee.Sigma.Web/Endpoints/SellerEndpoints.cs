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
            .Include(s => s.PickupAddresses)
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

        var seller = new SellerProfile
        {
            UserId = currentUser.Id,
            StoreName = request.StoreName.Trim(),
            Slug = slug,
            Description = request.Description?.Trim(),
            Pan = request.Pan.Trim().ToUpperInvariant(),
            Gstin = string.IsNullOrWhiteSpace(request.Gstin) ? null : request.Gstin.Trim().ToUpperInvariant(),
            ContactPhone = request.Phone?.Trim(),
            ContactEmail = request.Email?.Trim(),
            RegisteredAddress = $"{request.AddressLine1.Trim()}, {request.City.Trim()}, {request.State.Trim()} {request.Pincode.Trim()}",
            KycStatus = KycStatus.Submitted
        };

        seller.PickupAddresses.Add(new SellerPickupAddress
        {
            SellerId = 0,
            Label = request.AddressLabel?.Trim() ?? "Primary Warehouse",
            ContactName = request.ContactName?.Trim() ?? request.StoreName.Trim(),
            Phone = request.Phone?.Trim() ?? string.Empty,
            AddressLine1 = request.AddressLine1.Trim(),
            AddressLine2 = request.AddressLine2?.Trim(),
            City = request.City.Trim(),
            State = request.State.Trim(),
            Pincode = request.Pincode.Trim(),
            IsDefault = true
        });

        context.SellerProfiles.Add(seller);
        await context.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/seller/profile", ToDto(seller));
    }

    internal static SellerProfileDto ToDto(SellerProfile s) => new(
        s.Id,
        s.UserId,
        s.StoreName,
        s.Slug,
        s.Description,
        s.KycStatus.ToString(),
        s.KycRejectionReason,
        s.IsSuspended,
        s.IsVerifiedBadge,
        !string.IsNullOrEmpty(s.Pan) ? $"***{s.Pan[^Math.Min(4, s.Pan.Length)..]}" : null,
        !string.IsNullOrEmpty(s.Gstin) ? $"***{s.Gstin[^Math.Min(4, s.Gstin.Length)..]}" : null,
        s.AverageRating,
        s.RatingCount,
        s.PickupAddresses.Select(a => new PickupAddressDto(
            a.Id, a.Label, a.ContactName, a.Phone, a.AddressLine1, a.AddressLine2, a.City, a.State, a.Pincode, a.IsDefault)).ToList());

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
            .Include(s => s.PickupAddresses)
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
            .Include(s => s.PickupAddresses)
            .FirstOrDefaultAsync(s => s.Id == id, ct);

        if (seller is null)
            return TypedResults.NotFound();

        var action = request.Action?.Trim().ToLowerInvariant();
        if (action == "approve")
        {
            seller.KycStatus = KycStatus.Approved;
            seller.IsSuspended = false;
            seller.KycRejectionReason = null;
            seller.IsVerifiedBadge = true;
        }
        else if (action == "suspend")
        {
            seller.KycStatus = KycStatus.Suspended;
            seller.IsSuspended = true;
            seller.KycRejectionReason = request.Reason?.Trim();
        }
        else if (action == "reject")
        {
            seller.KycStatus = KycStatus.Rejected;
            seller.KycRejectionReason = request.Reason?.Trim();
        }
        else
        {
            return TypedResults.BadRequest("Action must be 'approve', 'reject', or 'suspend'.");
        }

        seller.ReviewedBy = currentUser.Id;
        seller.ReviewedAt = DateTimeOffset.UtcNow;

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
