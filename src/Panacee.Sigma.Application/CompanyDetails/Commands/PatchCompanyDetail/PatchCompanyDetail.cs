using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyDetails.Commands.PatchCompanyDetail;

public record PatchCompanyDetailCommand : IRequest
{
    public string? CompanyName { get; init; }
    public string? LegalName { get; init; }
    public string? RegistrationNumber { get; init; }
    public DateOnly? FoundedDate { get; init; }
    public BusinessType? BusinessType { get; init; }
    public string? Industry { get; init; }
    public string? Country { get; init; }
    public string? Location { get; init; }
    public string? BusinessAddress { get; init; }
    public string? ContactEmail { get; init; }
    public string? ContactPhone { get; init; }
    public string? WebsiteUrl { get; init; }
    public string? Bio { get; init; }
    public string? LogoUrl { get; init; }
    public string? IpAddress { get; init; }
}

public class PatchCompanyDetailCommandHandler : IRequestHandler<PatchCompanyDetailCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public PatchCompanyDetailCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(PatchCompanyDetailCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        var entity = await _context.CompanyDetails
            .FirstOrDefaultAsync(c => c.UserId == _currentUser.Id, cancellationToken);

        if (entity == null)
            throw new Exception($"CompanyDetail for user {_currentUser.Id} not found.");

        if (request.CompanyName != null) entity.CompanyName = request.CompanyName;
        if (request.LegalName != null) entity.LegalName = request.LegalName;
        if (request.RegistrationNumber != null) entity.RegistrationNumber = request.RegistrationNumber;
        if (request.FoundedDate.HasValue) entity.FoundedDate = request.FoundedDate.Value;
        if (request.BusinessType.HasValue) entity.BusinessType = request.BusinessType.Value;
        if (request.Industry != null) entity.Industry = request.Industry;
        if (request.Country != null) entity.Country = request.Country;
        if (request.Location != null) entity.Location = request.Location;
        if (request.BusinessAddress != null) entity.BusinessAddress = request.BusinessAddress;
        if (request.ContactEmail != null) entity.ContactEmail = request.ContactEmail;
        if (request.ContactPhone != null) entity.ContactPhone = request.ContactPhone;
        if (request.WebsiteUrl != null) entity.WebsiteUrl = request.WebsiteUrl;
        if (request.Bio != null) entity.Bio = request.Bio;
        if (request.LogoUrl != null) entity.LogoUrl = request.LogoUrl;
        if (request.IpAddress != null) entity.IpAddress = request.IpAddress;

        await _context.SaveChangesAsync(cancellationToken);
    }
}
