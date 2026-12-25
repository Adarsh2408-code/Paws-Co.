using Panacee.Sigma.Domain.Common;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Domain.Entities;

public class ProductMedia : BaseAuditableEntity
{
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public int? VariantId { get; set; }
    public ProductVariant? Variant { get; set; }

    public string StorageKey { get; set; } = string.Empty;
    public string OriginalUrl { get; set; } = string.Empty;
    public string? ThumbUrl { get; set; }
    public string? CardUrl { get; set; }
    public string? FullUrl { get; set; }
    public string? VideoUrl { get; set; }
    public ProductMediaType MediaType { get; set; } = ProductMediaType.Image;
    public MediaProcessingStatus ProcessingStatus { get; set; } = MediaProcessingStatus.Pending;
    public string? FailureReason { get; set; }
    public int SortOrder { get; set; }
}
