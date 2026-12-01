using Panacee.Sigma.Application.Common.Interfaces;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Application.CompanyDetails.Commands.DeleteCompanyDetail;

public record DeleteCompanyDetailCommand() : IRequest;

public class DeleteCompanyDetailCommandHandler : IRequestHandler<DeleteCompanyDetailCommand>
{
    private readonly IApplicationDbContext _context;
    private readonly IUser _currentUser;

    public DeleteCompanyDetailCommandHandler(IApplicationDbContext context, IUser currentUser)
    {
        _context = context;
        _currentUser = currentUser;
    }

    public async Task Handle(DeleteCompanyDetailCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(_currentUser.Id))
            throw new UnauthorizedAccessException();

        var entity = await _context.CompanyDetails
            .FirstOrDefaultAsync(c => c.UserId == _currentUser.Id, cancellationToken);

        Guard.Against.NotFound(_currentUser.Id, entity);

        _context.CompanyDetails.Remove(entity);
        await _context.SaveChangesAsync(cancellationToken);
    }
}
