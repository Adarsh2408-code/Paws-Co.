using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Constants;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Microsoft.EntityFrameworkCore;

using Panacee.Sigma.Application.UserDetails.Queries.GetCurrentUserDetail;

namespace Panacee.Sigma.Application.UserDetails.Commands.CreateUserDetail;

public record CreateUserDetailCommand : IRequest<UserDetailDto>
{
    public string? UserId { get; init; }

    public required string UserName { get; set; }

    public required string FullName { get; set; }

    public DateOnly? DateOfBirth { get; init; }

    public Gender Gender { get; init; }

    public string? Country { get; init; }

    public string? location { get; set; }

    public string? IpAddress { get; init; }

    public string? Bio { get; init; }

    [System.Text.Json.Serialization.JsonPropertyName("profileImage")]
    public string? ProfileImage { get; init; }

    public string? Title { get; init; }

    public PlanType PlanType { get; init; }

    public AccountType AccountType { get; init; } = AccountType.User;

    public bool IsActive { get; init; } = true;

    public bool IsBan { get; init; }

    public string? WebsiteUrl { get; init; }

    public string? LinkedInUrl { get; init; }

    public string? TwitterUrl { get; init; }

    public string? InstagramUrl { get; init; }
}

public class CreateUserDetailCommandHandler : IRequestHandler<CreateUserDetailCommand, UserDetailDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;
    private readonly IEjabberdService _ejabberdService;
    private readonly IGroupMembershipService _groupMembershipService;

    public CreateUserDetailCommandHandler(
        IApplicationDbContext context,
        IUser currentUser,
        IIdentityService identityService,
        IEjabberdService ejabberdService,
        IGroupMembershipService groupMembershipService)
    {
        _context = context;
        _currentUser = currentUser;
        _identityService = identityService;
        _ejabberdService = ejabberdService;
        _groupMembershipService = groupMembershipService;
    }

    public async Task<UserDetailDto> Handle(CreateUserDetailCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        var entity = await _context.UserDetails
            .FirstOrDefaultAsync(u => u.UserId == _currentUser.Id, cancellationToken);

        var isNew = entity == null;
        if (entity == null)
        {
            entity = new UserDetail 
            { 
                UserId = _currentUser.Id, 
                JoinedDate = DateTimeOffset.UtcNow,
                UserName = request.UserName,
                FullName = request.FullName,
                PlanType = PlanType.Free,
                IsBan = false,
            };
            _context.UserDetails.Add(entity);
        }

        var isAdmin = _currentUser.Roles?.Contains(Roles.Administrator) == true;

        entity.UserName = request.UserName;
        entity.FullName = request.FullName;
        entity.DateOfBirth = request.DateOfBirth;
        entity.Gender = request.Gender;
        entity.Country = request.Country;
        entity.location = request.location;
        entity.IpAddress = request.IpAddress;
        entity.Bio = request.Bio;
        entity.ProfileImage = request.ProfileImage;
        entity.Title = request.Title;
        if (isAdmin)
        {
            entity.PlanType = request.PlanType;
            entity.IsBan = request.IsBan;
        }
        else if (isNew)
        {
            entity.PlanType = PlanType.Free;
            entity.IsBan = false;
        }

        entity.AccountType = request.AccountType;
        entity.IsActive = request.IsActive;
        if (request.WebsiteUrl is not null)
        {
            entity.WebsiteUrl = string.IsNullOrWhiteSpace(request.WebsiteUrl) ? null : request.WebsiteUrl.Trim();
        }

        if (request.LinkedInUrl is not null)
        {
            entity.LinkedInUrl = string.IsNullOrWhiteSpace(request.LinkedInUrl) ? null : request.LinkedInUrl.Trim();
        }

        if (request.TwitterUrl is not null)
        {
            entity.TwitterUrl = string.IsNullOrWhiteSpace(request.TwitterUrl) ? null : request.TwitterUrl.Trim();
        }

        if (request.InstagramUrl is not null)
        {
            entity.InstagramUrl = string.IsNullOrWhiteSpace(request.InstagramUrl) ? null : request.InstagramUrl.Trim();
        }

        await _context.SaveChangesAsync(cancellationToken);
        
        var email = await _identityService.GetEmailAsync(_currentUser.Id!);

        // Fetch the created/updated DTO to return
        // We reuse the logic from GetCurrentUserDetail here manually or by mapping
        var dto = new UserDetailDto
        {
            Id = entity.Id,
            UserId = entity.UserId,
            UserName = entity.UserName,
            FullName = entity.FullName,
            DateOfBirth = entity.DateOfBirth,
            Gender = entity.Gender,
            JoinedDate = entity.JoinedDate,
            Country = entity.Country,
            location = entity.location,
            IpAddress = entity.IpAddress,
            Bio = entity.Bio,
            ProfileImage = entity.ProfileImage,
            Title = entity.Title,
            PlanType = entity.PlanType,
            AccountType = entity.AccountType,
            IsActive = entity.IsActive,
            IsBan = entity.IsBan,
            IsVerified = entity.IsVerified,
            Email = email,
            WebsiteUrl = entity.WebsiteUrl,
            LinkedInUrl = entity.LinkedInUrl,
            TwitterUrl = entity.TwitterUrl,
            InstagramUrl = entity.InstagramUrl,
        };

        try
        {
            var ejabberdUser = entity.Id.ToString();
            await _ejabberdService.RegisterUserAsync(ejabberdUser, ejabberdUser);
            if (isNew)
            {
                await _groupMembershipService.AssignDefaultRoomsAsync(entity.UserId, cancellationToken);
            }
        }
        catch
        {
            // UserDetails is already persisted; chat provisioning must not fail the profile update.
        }

        return dto;
    }
}
