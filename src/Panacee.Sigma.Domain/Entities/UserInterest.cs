namespace Panacee.Sigma.Domain.Entities;

public class UserInterest : BaseAuditableEntity
{
    public required string UserId { get; set; }

    public required string InterestKey { get; set; }
}
