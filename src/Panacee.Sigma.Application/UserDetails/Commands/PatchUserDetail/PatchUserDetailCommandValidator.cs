using FluentValidation;

namespace Panacee.Sigma.Application.UserDetails.Commands.PatchUserDetail;

public class PatchUserDetailCommandValidator : AbstractValidator<PatchUserDetailCommand>
{
    public PatchUserDetailCommandValidator()
    {
        // The RuleFor(v => v.Id) has been removed.

        RuleFor(v => v.UserName!)
            .MinimumLength(3)
            .MaximumLength(50)
            .Matches(@"^[a-zA-Z0-9._]+$")
            .When(v => v.UserName is not null && !string.IsNullOrWhiteSpace(v.UserName));

        RuleFor(v => v.Country)
            .MaximumLength(100)
            .When(v => v.Country is not null);

        RuleFor(v => v.IpAddress)
            .MaximumLength(45)
            .When(v => v.IpAddress is not null);

        RuleFor(v => v.Bio)
            .MaximumLength(2000)
            .When(v => v.Bio is not null);

        RuleFor(v => v.ProfileImage)
            .MaximumLength(2048)
            .When(v => v.ProfileImage is not null);

        RuleFor(v => v.Title)
            .MaximumLength(200)
            .When(v => v.Title is not null);

        RuleFor(v => v.WebsiteUrl)
            .MaximumLength(500)
            .Must(BeHttpUrlOrEmpty!)
            .When(v => v.WebsiteUrl is not null);

        RuleFor(v => v.LinkedInUrl)
            .MaximumLength(500)
            .Must(BeHttpUrlOrEmpty!)
            .When(v => v.LinkedInUrl is not null);

        RuleFor(v => v.TwitterUrl)
            .MaximumLength(500)
            .Must(BeHttpUrlOrEmpty!)
            .When(v => v.TwitterUrl is not null);

        RuleFor(v => v.InstagramUrl)
            .MaximumLength(500)
            .Must(BeHttpUrlOrEmpty!)
            .When(v => v.InstagramUrl is not null);
    }

    private static bool BeHttpUrlOrEmpty(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        return Uri.TryCreate(value.Trim(), UriKind.Absolute, out var uri)
               && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }
}
