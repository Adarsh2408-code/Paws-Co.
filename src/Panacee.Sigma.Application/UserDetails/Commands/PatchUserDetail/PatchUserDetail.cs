using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Enums;
using FluentValidation.Results;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.UserDetails.Commands.PatchUserDetail;

public record PatchUserDetailCommand : IRequest
{
    // Removed: public int Id { get; init; }

    public string? UserName { get; init; }

    public DateOnly? DateOfBirth { get; init; }
    public Gender? Gender { get; init; }
    public string? Country { get; init; }
    public string? Bio { get; init; }
    public string? ProfileImage { get; init; }
    public string? Title { get; init; }
    public string? IpAddress { get; init; }
    public AccountType? AccountType { get; init; }

    public string? WebsiteUrl { get; init; }

    public string? LinkedInUrl { get; init; }

    public string? TwitterUrl { get; init; }

    public string? InstagramUrl { get; init; }
}

public class PatchUserDetailCommandHandler : IRequestHandler<PatchUserDetailCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;
    private readonly IIdentityService _identityService;

    public PatchUserDetailCommandHandler(
        IApplicationDbContext context,
        IUser currentUser,
        IIdentityService identityService)
    {
        _context = context;
        _currentUser = currentUser;
        _identityService = identityService;
    }

    public async Task Handle(PatchUserDetailCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
        {
            throw new UnauthorizedAccessException();
        }

        // Find the record belonging to the CURRENT user
        var entity = await _context.UserDetails
            .FirstOrDefaultAsync(u => u.UserId == _currentUser.Id, cancellationToken);

        if (entity == null)
        {
            // Or throw a NotFoundException based on your architecture's convention
            throw new Exception($"UserDetail for user {_currentUser.Id} not found.");
        }

        if (request.UserName is not null)
        {
            var normalized = request.UserName.Trim();
            if (!string.Equals(normalized, entity.UserName, StringComparison.Ordinal))
            {
                var taken = await _context.UserDetails
                    .AnyAsync(u => u.UserName == normalized && u.UserId != _currentUser.Id, cancellationToken);
                if (taken)
                {
                    throw new Common.Exceptions.ValidationException(new[]
                    {
                        new ValidationFailure(nameof(PatchUserDetailCommand.UserName), "This username is already taken.")
                    });
                }

                var idResult = await _identityService.SetUserNameAsync(_currentUser.Id!, normalized);
                if (!idResult.Succeeded)
                {
                    throw new Common.Exceptions.ValidationException(idResult.Errors
                        .Select(e => new ValidationFailure(nameof(PatchUserDetailCommand.UserName), e)));
                }

                entity.UserName = normalized;
            }
        }

        // Apply patches (simplified example)
        if (request.DateOfBirth.HasValue) entity.DateOfBirth = request.DateOfBirth.Value;
        if (request.Gender.HasValue) entity.Gender = request.Gender.Value;
        if (request.IpAddress is not null)
            entity.IpAddress = request.IpAddress;
        if (request.Country != null) entity.Country = request.Country;
        if (request.Bio != null) entity.Bio = request.Bio;
        if (request.ProfileImage is not null)
            entity.ProfileImage = string.IsNullOrWhiteSpace(request.ProfileImage) ? null : request.ProfileImage;
        if (request.Title != null) entity.Title = request.Title;
        if (request.AccountType.HasValue) entity.AccountType = request.AccountType.Value;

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
    }
}
