using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Domain.Entities;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyMembers.Commands;

public record AssignCompanyMemberCommand(
    int CompanyDetailId,
    string UserId,
    string Role,
    string? Title
) : IRequest<CompanyMemberDto>;

public class AssignCompanyMemberCommandHandler : IRequestHandler<AssignCompanyMemberCommand, CompanyMemberDto>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public AssignCompanyMemberCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task<CompanyMemberDto> Handle(AssignCompanyMemberCommand request, CancellationToken cancellationToken)
    {
        var me = _currentUser.Id;
        if (string.IsNullOrWhiteSpace(me))
            throw new UnauthorizedAccessException();

        var company = await _context.CompanyDetails
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.CompanyDetailId, cancellationToken);
        if (company is null)
            throw new ApiException("Company not found.", "COMPANY_NOT_FOUND", 404);

        // Security: only the company owner can manage member assignments.
        if (!string.Equals(company.UserId, me, StringComparison.Ordinal))
            throw new ApiException("Forbidden.", "FORBIDDEN", 403);

        var existing = await _context.CompanyMembers
            .FirstOrDefaultAsync(
                x => x.CompanyDetailId == request.CompanyDetailId && x.UserId == request.UserId,
                cancellationToken);

        if (existing is null)
        {
            existing = new CompanyMember
            {
                CompanyDetailId = request.CompanyDetailId,
                UserId = request.UserId,
                Role = string.IsNullOrWhiteSpace(request.Role) ? "Member" : request.Role.Trim(),
                Title = string.IsNullOrWhiteSpace(request.Title) ? null : request.Title.Trim(),
                JoinedAt = DateTimeOffset.UtcNow,
                IsActive = true
            };
            _context.CompanyMembers.Add(existing);
        }
        else
        {
            existing.Role = string.IsNullOrWhiteSpace(request.Role) ? existing.Role : request.Role.Trim();
            existing.Title = string.IsNullOrWhiteSpace(request.Title) ? existing.Title : request.Title.Trim();
            existing.IsActive = true;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return new CompanyMemberDto
        {
            Id = existing.Id,
            CompanyDetailId = existing.CompanyDetailId,
            UserId = existing.UserId,
            Role = existing.Role,
            Title = existing.Title,
            JoinedAt = existing.JoinedAt,
            IsActive = existing.IsActive
        };
    }
}
