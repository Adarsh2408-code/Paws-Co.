using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyDetails.Commands.CreateCompanyDetail;

public record CreateCompanyDetailCommand : IRequest<int>
{
    public required string UserName { get; init; }
    public required string CompanyName { get; init; }
    public string? LegalName { get; init; }
    public string? RegistrationNumber { get; init; }
    public DateOnly? FoundedDate { get; init; }
    public BusinessType BusinessType { get; init; }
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
    public PlanType PlanType { get; init; }
    public bool IsVerified { get; init; }
    public bool IsActive { get; init; } = true;
    public bool IsBan { get; init; }
}

public class CreateCompanyDetailCommandHandler : IRequestHandler<CreateCompanyDetailCommand, int>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public CreateCompanyDetailCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<int> Handle(CreateCompanyDetailCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        var alreadyExists = await _context.CompanyDetails
            .AnyAsync(c => c.UserId == _currentUser.Id, cancellationToken);

        if (alreadyExists)
            throw new ApiException("Business profile already exists for this user.", "BUSINESS_ALREADY_EXISTS", 409);

        var entity = new CompanyDetail
        {
            UserId = _currentUser.Id,
            UserName = request.UserName,
            CompanyName = request.CompanyName,
            LegalName = request.LegalName,
            RegistrationNumber = request.RegistrationNumber,
            FoundedDate = request.FoundedDate,
            BusinessType = request.BusinessType,
            Industry = request.Industry,
            Country = request.Country,
            Location = request.Location,
            BusinessAddress = request.BusinessAddress,
            ContactEmail = request.ContactEmail,
            ContactPhone = request.ContactPhone,
            WebsiteUrl = request.WebsiteUrl,
            Bio = request.Bio,
            LogoUrl = request.LogoUrl,
            JoinedDate = DateTimeOffset.UtcNow,
            IpAddress = request.IpAddress,
            PlanType = request.PlanType,
            IsVerified = request.IsVerified,
            IsActive = request.IsActive,
            IsBan = request.IsBan
        };

        _context.CompanyDetails.Add(entity);
        await _context.SaveChangesAsync(cancellationToken);

        return entity.Id;
    }
}
