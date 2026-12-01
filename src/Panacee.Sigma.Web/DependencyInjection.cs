using System.Threading.RateLimiting;
using Azure.Identity;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Infrastructure.Data;
using Panacee.Sigma.Web.Services;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
namespace Microsoft.Extensions.DependencyInjection
{
    public static class DependencyInjection
    {
        public static void AddWebServices(this IHostApplicationBuilder builder)
        {
            const string corsPolicyName = "MyProductionPolicy";

            builder.Services.AddDatabaseDeveloperPageExceptionFilter();

            builder.Services.AddCors(options =>
            {
                options.AddPolicy(corsPolicyName, policy =>
                {
                    //if (builder.Environment.IsDevelopment())
                    //{
                    //    policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
                    //}
                    //else
                    //{
                    //    var origins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>();
                    //    policy.WithOrigins(origins ?? Array.Empty<string>())
                    //          .AllowAnyMethod()
                    //          .AllowAnyHeader();
                    //}
                    policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
                });
            });

            // Do not override authentication defaults here; Infrastructure configures authentication/identity.
            builder.Services.AddAuthorizationBuilder();

            builder.Services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

                options.AddPolicy("auth-credentials", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            AutoReplenishment = true,
                            PermitLimit = 30,
                            Window = TimeSpan.FromMinutes(1)
                        }));

                options.AddPolicy("auth-otp", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            AutoReplenishment = true,
                            PermitLimit = 20,
                            Window = TimeSpan.FromMinutes(1)
                        }));

                options.AddPolicy("auth-recovery", context =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                        factory: _ => new FixedWindowRateLimiterOptions
                        {
                            AutoReplenishment = true,
                            PermitLimit = 10,
                            Window = TimeSpan.FromMinutes(1)
                        }));
            });

            builder.Services.AddSingleton<IUser, CurrentUser>();

            builder.Services.AddMemoryCache();

            builder.Services.AddHttpClient("linkPreview", client =>
            {
                client.DefaultRequestHeaders.UserAgent.ParseAdd("SigmaLinkPreview/1.0");
                client.Timeout = TimeSpan.FromSeconds(10);
            });

            builder.Services.AddHostedService<ScheduledPostsPublisher>();

            builder.Services.AddHttpContextAccessor();
#if (!UseAspire)
            builder.Services.AddHealthChecks()
                .AddDbContextCheck<ApplicationDbContext>();
#endif

            builder.Services.AddExceptionHandler<CustomExceptionHandler>();

            // Customise default API behaviour
            builder.Services.Configure<ApiBehaviorOptions>(options =>
                options.SuppressModelStateInvalidFilter = true);

            builder.Services.AddEndpointsApiExplorer();
            builder.Services.Configure<FormOptions>(options => {
                options.MultipartBodyLengthLimit = 100_000_000; // ~95.4 MiB
                options.MemoryBufferThreshold = 1_048_576; // 1 MiB, spills multipart buffering to disk early
            });


            builder.Services.AddOpenApi(options =>
            {
                options.AddOperationTransformer<ApiExceptionOperationTransformer>();
                options.AddOperationTransformer<IdentityApiOperationTransformer>();
#if (UseApiOnly)
            options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
#endif
            });
        }

        public static void AddKeyVaultIfConfigured(this IHostApplicationBuilder builder)
        {
            var keyVaultUri = builder.Configuration["AZURE_KEY_VAULT_ENDPOINT"];
            if (!string.IsNullOrWhiteSpace(keyVaultUri))
            {
                builder.Configuration.AddAzureKeyVault(
                    new Uri(keyVaultUri),
                    new DefaultAzureCredential());
            }
        }
    }
}
