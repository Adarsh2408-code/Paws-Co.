namespace Panacee.Sigma.Domain.Enums;

public enum KycStatus
{
    Draft = 1,
    Submitted = 2,
    UnderReview = 3,
    Approved = 4,
    Rejected = 5,
    Suspended = 6
}

public enum KycDocumentType
{
    GstCertificate = 1,
    PanCard = 2,
    ShopLicence = 3,
    CancelledCheque = 4,
    IdProof = 5
}
