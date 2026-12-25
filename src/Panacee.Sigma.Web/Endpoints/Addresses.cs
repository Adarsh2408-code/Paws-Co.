using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;

namespace Panacee.Sigma.Web.Endpoints;

public sealed record AddressUpsertRequest(
    string Label,
    string RecipientName,
    string PhoneNumber,
    string Line1,
    string? Line2,
    string City,
    string State,
    string Pincode,
    bool IsDefault);

public class Addresses : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.RequireAuthorization();
        groupBuilder.MapGet(GetMyAddresses);
        groupBuilder.MapPost(CreateAddress);
        groupBuilder.MapPut(UpdateAddress, "{id:int}");
        groupBuilder.MapDelete(DeleteAddress, "{id:int}");
    }

    public async Task<IResult> GetMyAddresses(IApplicationDbContext db, IUser user, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var items = await db.UserAddresses
            .AsNoTracking()
            .Where(a => a.UserId == user.Id)
            .OrderByDescending(a => a.IsDefault)
            .ThenByDescending(a => a.Created)
            .ToListAsync(ct);

        return TypedResults.Ok(items);
    }

    public async Task<IResult> CreateAddress(
        [FromBody] AddressUpsertRequest request,
        IApplicationDbContext db,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        if (request.IsDefault)
        {
            await ClearDefaultAsync(db, user.Id, ct);
        }

        var entity = new UserAddress
        {
            UserId = user.Id,
            Label = request.Label.Trim(),
            RecipientName = request.RecipientName.Trim(),
            PhoneNumber = request.PhoneNumber.Trim(),
            Line1 = request.Line1.Trim(),
            Line2 = request.Line2?.Trim(),
            City = request.City.Trim(),
            State = request.State.Trim(),
            Pincode = request.Pincode.Trim(),
            IsDefault = request.IsDefault
        };

        db.UserAddresses.Add(entity);
        await db.SaveChangesAsync(ct);

        return TypedResults.Created($"/api/Addresses/{entity.Id}", entity);
    }

    public async Task<IResult> UpdateAddress(
        int id,
        [FromBody] AddressUpsertRequest request,
        IApplicationDbContext db,
        IUser user,
        CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var entity = await db.UserAddresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == user.Id, ct);
        if (entity is null) return TypedResults.NotFound();

        if (request.IsDefault && !entity.IsDefault)
        {
            await ClearDefaultAsync(db, user.Id, ct);
        }

        entity.Label = request.Label.Trim();
        entity.RecipientName = request.RecipientName.Trim();
        entity.PhoneNumber = request.PhoneNumber.Trim();
        entity.Line1 = request.Line1.Trim();
        entity.Line2 = request.Line2?.Trim();
        entity.City = request.City.Trim();
        entity.State = request.State.Trim();
        entity.Pincode = request.Pincode.Trim();
        entity.IsDefault = request.IsDefault;

        await db.SaveChangesAsync(ct);
        return TypedResults.Ok(entity);
    }

    public async Task<IResult> DeleteAddress(int id, IApplicationDbContext db, IUser user, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(user.Id)) return TypedResults.Unauthorized();

        var entity = await db.UserAddresses.FirstOrDefaultAsync(a => a.Id == id && a.UserId == user.Id, ct);
        if (entity is null) return TypedResults.NotFound();

        db.UserAddresses.Remove(entity);
        await db.SaveChangesAsync(ct);
        return TypedResults.NoContent();
    }

    private static async Task ClearDefaultAsync(IApplicationDbContext db, string userId, CancellationToken ct)
    {
        var defaults = await db.UserAddresses
            .Where(a => a.UserId == userId && a.IsDefault)
            .ToListAsync(ct);

        foreach (var d in defaults)
        {
            d.IsDefault = false;
        }
    }
}
