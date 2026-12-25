using System.Net;
using System.Text;
using System.Text.Json;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using NUnit.Framework;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Media;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;
using Panacee.Sigma.Infrastructure.Data;
using Panacee.Sigma.Infrastructure.rabbitmq;
using Panacee.Sigma.Infrastructure.Services.Media;
using Panacee.Sigma.Web.Endpoints;

namespace Panacee.Sigma.Application.UnitTests;

public class MediaUploadHardeningTests
{
    private const string CallbackSecret = "super-secret-worker-hmac-key-12345";

    private static readonly byte[] ValidJpegBytes = [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x02];
    private static readonly byte[] ValidPngBytes = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x01];
    private static readonly byte[] ValidWebpBytes = [(byte)'R', (byte)'I', (byte)'F', (byte)'F', 0x24, 0x00, 0x00, 0x00, (byte)'W', (byte)'E', (byte)'B', (byte)'P', 0x00];
    private static readonly byte[] ValidMp4Bytes = [0x00, 0x00, 0x00, 0x18, (byte)'f', (byte)'t', (byte)'y', (byte)'p', (byte)'m', (byte)'p', (byte)'4', (byte)'2', 0x00];

    private static ApplicationDbContext CreateDbContext(out SqliteConnection connection)
    {
        connection = new SqliteConnection("DataSource=:memory:");
        connection.Open();
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlite(connection)
            .Options;
        var db = new ApplicationDbContext(options);
        db.Database.EnsureCreated();
        return db;
    }

    private static IUser MockUser(string userId)
    {
        var mock = new Mock<IUser>();
        mock.Setup(u => u.Id).Returns(userId);
        return mock.Object;
    }

    private static IFormFile CreateFormFile(byte[] content, string fileName, string contentType, long? reportedLength = null)
    {
        var length = reportedLength ?? content.Length;
        var mock = new Mock<IFormFile>();
        mock.Setup(f => f.FileName).Returns(fileName);
        mock.Setup(f => f.ContentType).Returns(contentType);
        mock.Setup(f => f.Length).Returns(length);
        mock.Setup(f => f.OpenReadStream()).Returns(() => new MemoryStream(content));
        return mock.Object;
    }

    private static IConfiguration BuildConfig(string? callbackSecret = CallbackSecret) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["MediaWorker:CallbackSecret"] = callbackSecret,
                ["MediaWorker:CallbackBaseUrl"] = "https://api.pawsco.test",
                ["AwsS3:BucketName"] = "pawsco-media",
                ["AwsS3:Region"] = "auto",
                ["AwsS3:ServiceURL"] = "https://acct.r2.cloudflarestorage.com",
                ["AwsS3:ForcePathStyle"] = "true"
            })
            .Build();

    private static async Task<(SellerProfile Seller1, SellerProfile Seller2, Product Product1)> SeedSellerAndProductAsync(ApplicationDbContext db)
    {
        var category = new Category { Name = "Dog Food", Slug = "dog-food", Species = PetSpecies.Dog };
        db.Categories.Add(category);

        var seller1 = new SellerProfile
        {
            UserId = "seller-1",
            StoreName = "Happy Paws",
            Slug = "happy-paws",
            Pan = "ABCDE1234F",
            KycStatus = KycStatus.Approved
        };
        var seller2 = new SellerProfile
        {
            UserId = "seller-2",
            StoreName = "Other Store",
            Slug = "other-store",
            Pan = "FGHIJ5678K",
            KycStatus = KycStatus.Approved
        };
        db.SellerProfiles.AddRange(seller1, seller2);
        await db.SaveChangesAsync();

        var product = new Product
        {
            SellerProfileId = seller1.Id,
            CategoryId = category.Id,
            Title = "Salmon Kibble",
            Slug = "salmon-kibble",
            Description = "Nutritious food",
            Species = PetSpecies.Dog,
            Status = ProductStatus.Active
        };
        db.Products.Add(product);
        await db.SaveChangesAsync();

        return (seller1, seller2, product);
    }

    [Test]
    public async Task Validator_AcceptsValidFormats_AndGeneratesUuidKey()
    {
        var cases = new[]
        {
            (Bytes: ValidJpegBytes, Mime: "image/jpeg", Ext: "jpg", Type: ProductMediaType.Image),
            (Bytes: ValidPngBytes, Mime: "image/png", Ext: "png", Type: ProductMediaType.Image),
            (Bytes: ValidWebpBytes, Mime: "image/webp", Ext: "webp", Type: ProductMediaType.Image),
            (Bytes: ValidMp4Bytes, Mime: "video/mp4", Ext: "mp4", Type: ProductMediaType.Video),
        };

        foreach (var testCase in cases)
        {
            using var ms = new MemoryStream(testCase.Bytes);
            var result = await MediaUploadValidator.ValidateAsync(ms, testCase.Mime, testCase.Bytes.Length);
            Assert.That(result.IsValid, Is.True, $"Expected {testCase.Mime} to be valid.");
            Assert.That(result.File!.Extension, Is.EqualTo(testCase.Ext));
            Assert.That(result.File.MediaType, Is.EqualTo(testCase.Type));

            var key = MediaUploadValidator.GenerateRawObjectKey(42, result.File.Extension);
            Assert.That(key, Does.StartWith("raw/42/"));
            Assert.That(key, Does.EndWith($".{testCase.Ext}"));
        }
    }

    [Test]
    public async Task UploadProductMedia_RejectsSpoofedMimeAndMagicBytes()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        var awsMock = new Mock<IAwsMediaService>(MockBehavior.Strict);
        var pubMock = new Mock<IMediaPublisher>(MockBehavior.Strict);
        var endpoint = new SellerProductMediaEndpoints();

        // PNG magic bytes claiming image/jpeg
        var spoofedFile = CreateFormFile(ValidPngBytes, "../../evil.jpg", "image/jpeg");
        var result = await endpoint.UploadProductMedia(
            product.Id,
            spoofedFile,
            null,
            db,
            MockUser("seller-1"),
            awsMock.Object,
            pubMock.Object,
            BuildConfig(),
            NullLogger<SellerProductMediaEndpoints>.Instance,
            CancellationToken.None);

        Assert.That(result, Is.TypeOf<ProblemHttpResult>());
        var problem = (ProblemHttpResult)result;
        Assert.That(problem.StatusCode, Is.EqualTo(StatusCodes.Status400BadRequest));
        Assert.That(await db.ProductMedias.CountAsync(), Is.EqualTo(0));
    }

    [Test]
    public async Task UploadProductMedia_RejectsOversizedImagePayload()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        var awsMock = new Mock<IAwsMediaService>(MockBehavior.Strict);
        var pubMock = new Mock<IMediaPublisher>(MockBehavior.Strict);
        var endpoint = new SellerProductMediaEndpoints();

        var oversizedImage = CreateFormFile(ValidJpegBytes, "huge.jpg", "image/jpeg", MediaUploadValidator.MaxImageBytes + 1);
        var result = await endpoint.UploadProductMedia(
            product.Id,
            oversizedImage,
            null,
            db,
            MockUser("seller-1"),
            awsMock.Object,
            pubMock.Object,
            BuildConfig(),
            NullLogger<SellerProductMediaEndpoints>.Instance,
            CancellationToken.None);

        Assert.That(result, Is.TypeOf<ProblemHttpResult>());
        var problem = (ProblemHttpResult)result;
        Assert.That(problem.StatusCode, Is.EqualTo(StatusCodes.Status413PayloadTooLarge));
        Assert.That(await db.ProductMedias.CountAsync(), Is.EqualTo(0));
    }

    [Test]
    public async Task UploadProductMedia_RejectsUnauthorizedSeller()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        var awsMock = new Mock<IAwsMediaService>(MockBehavior.Strict);
        var pubMock = new Mock<IMediaPublisher>(MockBehavior.Strict);
        var endpoint = new SellerProductMediaEndpoints();

        var validFile = CreateFormFile(ValidJpegBytes, "photo.jpg", "image/jpeg");
        var result = await endpoint.UploadProductMedia(
            product.Id,
            validFile,
            null,
            db,
            MockUser("seller-2"),
            awsMock.Object,
            pubMock.Object,
            BuildConfig(),
            NullLogger<SellerProductMediaEndpoints>.Instance,
            CancellationToken.None);

        Assert.That(result, Is.TypeOf<ForbidHttpResult>());
        Assert.That(await db.ProductMedias.CountAsync(), Is.EqualTo(0));
    }

    [Test]
    public async Task UploadProductMedia_CreatesPendingRow_StreamsToStorage_PublishesToDlqQueue_Returns202()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        string? capturedKey = null;
        string? capturedContentType = null;
        object? capturedJob = null;
        string? capturedQueue = null;

        var awsMock = new Mock<IAwsMediaService>();
        awsMock.Setup(s => s.UploadStreamAsync(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .Callback<Stream, string, string, CancellationToken>((_, key, ct, _) =>
            {
                capturedKey = key;
                capturedContentType = ct;
            })
            .ReturnsAsync((Stream _, string key, string _, CancellationToken _) =>
                new AwsMediaUploadResult($"https://cdn.pawsco.test/{key}", key));

        var pubMock = new Mock<IMediaPublisher>();
        pubMock.Setup(p => p.PublishAsync(It.IsAny<object>(), It.IsAny<string>()))
            .Callback<object, string>((job, queue) =>
            {
                capturedJob = job;
                capturedQueue = queue;
            })
            .Returns(Task.CompletedTask);

        var endpoint = new SellerProductMediaEndpoints();
        var validFile = CreateFormFile(ValidJpegBytes, "../../user-filename.exe.jpg", "image/jpeg");

        var result = await endpoint.UploadProductMedia(
            product.Id,
            validFile,
            null,
            db,
            MockUser("seller-1"),
            awsMock.Object,
            pubMock.Object,
            BuildConfig(),
            NullLogger<SellerProductMediaEndpoints>.Instance,
            CancellationToken.None);

        Assert.That(result, Is.TypeOf<Accepted<MediaUploadAcceptedResponse>>());
        var accepted = (Accepted<MediaUploadAcceptedResponse>)result;
        Assert.That(accepted.Value, Is.Not.Null);
        Assert.That(accepted.Value!.ProcessingStatus, Is.EqualTo(nameof(MediaProcessingStatus.Pending)));
        Assert.That(accepted.Value.StorageKey, Does.StartWith($"raw/{product.Id}/"));
        Assert.That(accepted.Value.StorageKey, Does.EndWith(".jpg"));
        Assert.That(accepted.Value.StorageKey, Does.Not.Contain("user-filename"));

        Assert.That(capturedKey, Is.EqualTo(accepted.Value.StorageKey));
        Assert.That(capturedContentType, Is.EqualTo("image/jpeg"));
        Assert.That(capturedQueue, Is.EqualTo(MediaQueueConstants.ProcessQueue));
        Assert.That(capturedJob, Is.TypeOf<MediaProcessJobMessage>());

        var saved = await db.ProductMedias.FindAsync(accepted.Value.MediaId);
        Assert.That(saved, Is.Not.Null);
        Assert.That(saved!.ProcessingStatus, Is.EqualTo(MediaProcessingStatus.Pending));
        Assert.That(saved.OriginalUrl, Is.EqualTo($"https://cdn.pawsco.test/{capturedKey}"));

        // Verify status endpoint returns the pending record
        var statusResult = await endpoint.GetMediaStatus(product.Id, saved.Id, db, MockUser("seller-1"), CancellationToken.None);
        Assert.That(statusResult, Is.TypeOf<Ok<MediaStatusResponse>>());
        var statusPayload = ((Ok<MediaStatusResponse>)statusResult).Value!;
        Assert.That(statusPayload.ProcessingStatus, Is.EqualTo("Pending"));
    }

    [Test]
    public async Task UploadProductMedia_DoesNotExposeExceptionMessage_WhenStorageThrows()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        var awsMock = new Mock<IAwsMediaService>();
        awsMock.Setup(s => s.UploadStreamAsync(It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("SECRET_BUCKET_CREDENTIALS_LEAK"));

        var pubMock = new Mock<IMediaPublisher>(MockBehavior.Strict);
        var endpoint = new SellerProductMediaEndpoints();

        var result = await endpoint.UploadProductMedia(
            product.Id,
            CreateFormFile(ValidPngBytes, "safe.png", "image/png"),
            null,
            db,
            MockUser("seller-1"),
            awsMock.Object,
            pubMock.Object,
            BuildConfig(),
            NullLogger<SellerProductMediaEndpoints>.Instance,
            CancellationToken.None);

        Assert.That(result, Is.TypeOf<ProblemHttpResult>());
        var problem = (ProblemHttpResult)result;
        Assert.That(problem.StatusCode, Is.EqualTo(StatusCodes.Status500InternalServerError));
        Assert.That(problem.ProblemDetails.Detail, Does.Not.Contain("SECRET_BUCKET_CREDENTIALS_LEAK"));
    }

    [Test]
    public async Task InternalCallback_RejectsMissingOrInvalidSignature_With401()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        var media = new ProductMedia
        {
            ProductId = product.Id,
            StorageKey = $"raw/{product.Id}/test.jpg",
            OriginalUrl = "https://cdn.pawsco.test/raw/test.jpg",
            ProcessingStatus = MediaProcessingStatus.Pending
        };
        db.ProductMedias.Add(media);
        await db.SaveChangesAsync();

        var endpoint = new InternalMediaEndpoints();
        var bodyBytes = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new { status = "Ready", thumbUrl = "https://cdn.pawsco.test/t.webp" }));

        // Missing signature
        var missingCtx = new DefaultHttpContext();
        missingCtx.Request.Body = new MemoryStream(bodyBytes);
        var missingResult = await endpoint.CompleteMediaProcessing(
            media.Id, missingCtx, BuildConfig(), db, NullLogger<InternalMediaEndpoints>.Instance, CancellationToken.None);
        Assert.That(missingResult, Is.TypeOf<UnauthorizedHttpResult>());

        // Bad signature
        var badCtx = new DefaultHttpContext();
        badCtx.Request.Body = new MemoryStream(bodyBytes);
        badCtx.Request.Headers[InternalMediaEndpoints.SignatureHeaderName] = "deadbeef";
        var badResult = await endpoint.CompleteMediaProcessing(
            media.Id, badCtx, BuildConfig(), db, NullLogger<InternalMediaEndpoints>.Instance, CancellationToken.None);
        Assert.That(badResult, Is.TypeOf<UnauthorizedHttpResult>());

        // Missing secret fails closed
        var noSecretCtx = new DefaultHttpContext();
        noSecretCtx.Request.Body = new MemoryStream(bodyBytes);
        noSecretCtx.Request.Headers[InternalMediaEndpoints.SignatureHeaderName] = InternalMediaEndpoints.ComputeHmacSignature(bodyBytes, CallbackSecret);
        var noSecretResult = await endpoint.CompleteMediaProcessing(
            media.Id, noSecretCtx, BuildConfig(callbackSecret: null), db, NullLogger<InternalMediaEndpoints>.Instance, CancellationToken.None);
        Assert.That(noSecretResult, Is.TypeOf<UnauthorizedHttpResult>());

        var reloaded = await db.ProductMedias.AsNoTracking().FirstAsync(m => m.Id == media.Id);
        Assert.That(reloaded.ProcessingStatus, Is.EqualTo(MediaProcessingStatus.Pending));
    }

    [Test]
    public async Task InternalCallback_UpdatesMediaToReadyAndFailed_OnValidHmacSignature()
    {
        await using var db = CreateDbContext(out var conn);
        using var _ = conn;
        var (_, _, product) = await SeedSellerAndProductAsync(db);

        var media = new ProductMedia
        {
            ProductId = product.Id,
            StorageKey = $"raw/{product.Id}/test.jpg",
            OriginalUrl = "https://cdn.pawsco.test/raw/test.jpg",
            ProcessingStatus = MediaProcessingStatus.Pending
        };
        db.ProductMedias.Add(media);
        await db.SaveChangesAsync();

        var endpoint = new InternalMediaEndpoints();

        // Valid Ready callback
        var readyBody = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
        {
            status = "Ready",
            thumbUrl = "https://cdn.pawsco.test/processed/1/thumb.webp",
            cardUrl = "https://cdn.pawsco.test/processed/1/card.webp",
            fullUrl = "https://cdn.pawsco.test/processed/1/full.webp",
            videoUrl = (string?)null
        }));
        var readyCtx = new DefaultHttpContext();
        readyCtx.Request.Body = new MemoryStream(readyBody);
        readyCtx.Request.Headers[InternalMediaEndpoints.SignatureHeaderName] =
            InternalMediaEndpoints.ComputeHmacSignature(readyBody, CallbackSecret);

        var readyResult = await endpoint.CompleteMediaProcessing(
            media.Id, readyCtx, BuildConfig(), db, NullLogger<InternalMediaEndpoints>.Instance, CancellationToken.None);

        Assert.That(readyResult, Is.TypeOf<Ok<MediaCompletionResponse>>());
        var updatedReady = await db.ProductMedias.AsNoTracking().FirstAsync(m => m.Id == media.Id);
        Assert.That(updatedReady.ProcessingStatus, Is.EqualTo(MediaProcessingStatus.Ready));
        Assert.That(updatedReady.ThumbUrl, Is.EqualTo("https://cdn.pawsco.test/processed/1/thumb.webp"));
        Assert.That(updatedReady.CardUrl, Is.EqualTo("https://cdn.pawsco.test/processed/1/card.webp"));
        Assert.That(updatedReady.FullUrl, Is.EqualTo("https://cdn.pawsco.test/processed/1/full.webp"));

        // Valid Failed callback
        var failedBody = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
        {
            status = "Failed",
            failureReason = "Corrupt image header"
        }));
        var failedCtx = new DefaultHttpContext();
        failedCtx.Request.Body = new MemoryStream(failedBody);
        failedCtx.Request.Headers[InternalMediaEndpoints.SignatureHeaderName] =
            "sha256=" + InternalMediaEndpoints.ComputeHmacSignature(failedBody, CallbackSecret);

        var failedResult = await endpoint.CompleteMediaProcessing(
            media.Id, failedCtx, BuildConfig(), db, NullLogger<InternalMediaEndpoints>.Instance, CancellationToken.None);

        Assert.That(failedResult, Is.TypeOf<Ok<MediaCompletionResponse>>());
        var updatedFailed = await db.ProductMedias.AsNoTracking().FirstAsync(m => m.Id == media.Id);
        Assert.That(updatedFailed.ProcessingStatus, Is.EqualTo(MediaProcessingStatus.Failed));
        Assert.That(updatedFailed.FailureReason, Is.EqualTo("Corrupt image header"));
    }

    [Test]
    public async Task AwsS3MediaService_SupportsServiceUrlAndForcePathStyle_AndStreamsDirectly()
    {
        PutObjectRequest? capturedRequest = null;
        var s3Mock = new Mock<IAmazonS3>();
        s3Mock.Setup(c => c.PutObjectAsync(It.IsAny<PutObjectRequest>(), It.IsAny<CancellationToken>()))
            .Callback<PutObjectRequest, CancellationToken>((req, _) => capturedRequest = req)
            .ReturnsAsync(new PutObjectResponse { HttpStatusCode = HttpStatusCode.OK });

        var service = new AwsS3MediaService(s3Mock.Object, BuildConfig(), NullLogger<AwsS3MediaService>.Instance);
        using var inputStream = new MemoryStream(ValidJpegBytes);

        var result = await service.UploadStreamAsync(inputStream, "raw/10/uuid.jpg", "image/jpeg");

        Assert.That(result.Key, Is.EqualTo("raw/10/uuid.jpg"));
        Assert.That(result.Url, Is.EqualTo("https://acct.r2.cloudflarestorage.com/pawsco-media/raw/10/uuid.jpg"));
        Assert.That(capturedRequest, Is.Not.Null);
        Assert.That(capturedRequest!.InputStream, Is.SameAs(inputStream));
        Assert.That(capturedRequest.DisablePayloadSigning, Is.True);
        Assert.That(capturedRequest.ContentType, Is.EqualTo("image/jpeg"));
    }

    [Test]
    public void MediaPublisher_DeclaresDeadLetterExchangeAndQueueArguments()
    {
        var args = MediaPublisher.BuildProcessQueueArguments();
        Assert.That(args["x-dead-letter-exchange"], Is.EqualTo(MediaQueueConstants.DeadLetterExchange));
        Assert.That(args["x-dead-letter-routing-key"], Is.EqualTo(MediaQueueConstants.DeadLetterRoutingKey));
        Assert.That(MediaQueueConstants.ProcessQueue, Is.EqualTo("media.process"));
        Assert.That(MediaQueueConstants.DeadLetterQueue, Is.EqualTo("media.process.dlq"));
    }
}
