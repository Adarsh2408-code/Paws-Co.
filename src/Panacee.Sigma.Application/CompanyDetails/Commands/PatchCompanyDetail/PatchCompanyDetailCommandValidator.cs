using FluentValidation;

namespace Panacee.Sigma.Application.CompanyDetails.Commands.PatchCompanyDetail;

public class PatchCompanyDetailCommandValidator : AbstractValidator<PatchCompanyDetailCommand>
{
    public PatchCompanyDetailCommandValidator()
    {
        RuleFor(v => v.CompanyName)
            .MaximumLength(200)
            .When(v => v.CompanyName is not null);

        RuleFor(v => v.ContactEmail)
            .EmailAddress()
            .When(v => !string.IsNullOrWhiteSpace(v.ContactEmail));

        RuleFor(v => v.ContactPhone)
            .MaximumLength(30)
            .When(v => v.ContactPhone is not null);

        RuleFor(v => v.WebsiteUrl)
            .Must(uri => Uri.TryCreate(uri, UriKind.Absolute, out _))
            .WithMessage("WebsiteUrl must be a valid absolute URL.")
            .When(v => !string.IsNullOrWhiteSpace(v.WebsiteUrl));

        RuleFor(v => v.Bio)
            .MaximumLength(2000)
            .When(v => v.Bio is not null);

        RuleFor(v => v.Location)
            .MaximumLength(255)
            .When(v => v.Location is not null);

        RuleFor(v => v.BusinessAddress)
            .MaximumLength(500)
            .When(v => v.BusinessAddress is not null);
    }
}
