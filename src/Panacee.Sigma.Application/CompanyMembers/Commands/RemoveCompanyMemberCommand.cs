using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyMembers.Commands;

public record RemoveCompanyMemberCommand(int CompanyDetailId, string UserId) : IRequest;

public class RemoveCompanyMemberCommandHandler : IRequestHandler<RemoveCompanyMemberCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public RemoveCompanyMemberCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(RemoveCompanyMemberCommand request, CancellationToken cancellationToken)
    {
        var me = _currentUser.Id;
        if (string.IsNullOrWhiteSpace(me))
            throw new UnauthorizedAccessException();

        var company = await _context.CompanyDetails
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == request.CompanyDetailId, cancellationToken);
        if (company is null)
            throw new ApiException("Company not found.", "COMPANY_NOT_FOUND", 404);

        if (!string.Equals(company.UserId, me, StringComparison.Ordinal))
            throw new ApiException("Forbidden.", "FORBIDDEN", 403);

        var member = await _context.CompanyMembers
            .FirstOrDefaultAsync(
                x => x.CompanyDetailId == request.CompanyDetailId && x.UserId == request.UserId,
                cancellationToken);
        if (member is null)
            return;

        _context.CompanyMembers.Remove(member);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
