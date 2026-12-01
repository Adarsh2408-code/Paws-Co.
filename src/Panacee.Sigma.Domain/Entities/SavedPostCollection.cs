namespace Panacee.Sigma.Domain.Entities;

public class SavedPostCollection : BaseAuditableEntity
{
    public required string UserId { get; set; }
    
    public int SavedPostId { get; set; }
    
    public string? CollectionName { get; set; }
    
    public Post? SavedPost { get; set; }
}
 