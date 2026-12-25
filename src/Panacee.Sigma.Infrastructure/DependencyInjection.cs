using Panacee.Sigma.Application.Common.Interfaces;
using Amazon;
using Amazon.Runtime;
using Amazon.S3;
using Panacee.Sigma.Domain.Constants;
using Panacee.Sigma.Infrastructure.Data;
using Panacee.Sigma.Infrastructure.Data.Interceptors;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace Microsoft.Extensions.DependencyInjection;

public static class DependencyInjection
{
    public static void AddInfrastructureServices(this IHostApplicationBuilder builder)
    {
        var connectionString = builder.Configuration.GetConnectionString("Panacee.SigmaDb");
        Guard.Against.Null(connectionString, message: "Connection string 'Panacee.SigmaDb' not found.");

        builder.Services.AddScoped<ISaveChangesInterceptor, AuditableEntityInterceptor>();
        builder.Services.AddScoped<ISaveChangesInterceptor, DispatchDomainEventsInterceptor>();

        builder.Services.AddDbContext<ApplicationDbContext>((sp, options) =>
        {
            options.AddInterceptors(sp.GetServices<ISaveChangesInterceptor>());

            var provider = builder.Configuration["DatabaseProvider"];
            if (string.IsNullOrWhiteSpace(provider))
            {
                provider = builder.Environment.IsProduction() ? "PostgreSQL" : "Sqlite";
            }

            if (string.Equals(provider, "PostgreSQL", StringComparison.OrdinalIgnoreCase))
            {
                options.UseNpgsql(connectionString, npgsql =>
                {
                    npgsql.EnableRetryOnFailure(
                        maxRetryCount: 6,
                        maxRetryDelay: TimeSpan.FromSeconds(30),
                        errorCodesToAdd: null);
                    npgsql.CommandTimeout(120);
                });
            }
            else
            {
                options.UseSqlite(connectionString);
            }
        });

#if (UseAspire)
        builder.EnrichSqlServerDbContext<ApplicationDbContext>();
#endif

        builder.Services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<ApplicationDbContext>());

        builder.Services.AddScoped<ApplicationDbContextInitialiser>();

#if (UseApiOnly)
        builder.Services.AddAuthentication()
            .AddBearerToken(IdentityConstants.BearerScheme);

        builder.Services.AddAuthorizationBuilder();

        builder.Services
            .AddIdentityCore<ApplicationUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddApiEndpoints();
#else
        builder.Services.AddAuthentication(options =>
            {
                //options.DefaultScheme = IdentityConstants.ApplicationScheme;
                //options.DefaultSignInScheme = IdentityConstants.ExternalScheme;
                options.DefaultAuthenticateScheme = IdentityConstants.BearerScheme;
                options.DefaultChallengeScheme = IdentityConstants.BearerScheme;
                options.DefaultSignInScheme = IdentityConstants.BearerScheme;
            })
            .AddBearerToken(IdentityConstants.BearerScheme)
            .AddIdentityCookies();

        builder.Services.AddAuthorizationBuilder();

        builder.Services
            .AddIdentityCore<ApplicationUser>()
            .AddRoles<IdentityRole>()
            .AddEntityFrameworkStores<ApplicationDbContext>()
            .AddSignInManager()
            .AddDefaultTokenProviders()
            .AddTokenProvider<EmailTokenProvider<ApplicationUser>>("OtpEmailProvider")
            .AddApiEndpoints();
#endif

        builder.Services.AddSingleton(TimeProvider.System);
        builder.Services.AddTransient<IIdentityService, IdentityService>();
        builder.Services.AddTransient<Panacee.Sigma.Application.Common.Interfaces.IEmailSender, Panacee.Sigma.Infrastructure.Services.Email.EmailService>();
        builder.Services.AddTransient<Panacee.Sigma.Application.Common.Interfaces.IFeatureFlagService, Panacee.Sigma.Infrastructure.Services.FeatureFlags.FeatureFlagService>();
        builder.Services.AddScoped<ISearchService, Panacee.Sigma.Infrastructure.Services.Search.EfCatalogSearchService>();
        builder.Services.AddScoped<Panacee.Sigma.Infrastructure.Services.Settlements.SettlementCalculationService>();
        builder.Services.AddSingleton<IPaymentGateway, Panacee.Sigma.Infrastructure.Services.Shipping.DevPaymentGateway>();
        if (builder.Environment.IsDevelopment())
        {
            builder.Services.AddSingleton<IShippingProvider, Panacee.Sigma.Infrastructure.Services.Shipping.DevShippingProvider>();
        }
        else
        {
            builder.Services.AddHttpClient<IShippingProvider, Panacee.Sigma.Infrastructure.Services.Shipping.ShiprocketShippingProvider>();
        }
        builder.Services.AddHostedService<Panacee.Sigma.Infrastructure.Services.Outbox.OutboxDispatcherService>();

        builder.Services.AddSingleton<IAmazonS3>(_ =>
        {
            var regionName = builder.Configuration["AwsS3:Region"];
            var serviceUrl = builder.Configuration["AwsS3:ServiceURL"];
            var forcePathStyle = bool.TryParse(builder.Configuration["AwsS3:ForcePathStyle"], out var fps) && fps;
            var accessKey = builder.Configuration["AwsS3:AccessKey"];
            var secretKey = builder.Configuration["AwsS3:SecretKey"];

            var s3Config = new AmazonS3Config
            {
                ForcePathStyle = forcePathStyle
            };

            if (!string.IsNullOrWhiteSpace(serviceUrl))
            {
                s3Config.ServiceURL = serviceUrl;
                s3Config.AuthenticationRegion = string.IsNullOrWhiteSpace(regionName) ? "auto" : regionName;
            }
            else
            {
                s3Config.RegionEndpoint = RegionEndpoint.GetBySystemName(
                    string.IsNullOrWhiteSpace(regionName) ? "eu-north-1" : regionName);
            }

            if (!string.IsNullOrWhiteSpace(accessKey) && !string.IsNullOrWhiteSpace(secretKey))
            {
                var credentials = new BasicAWSCredentials(accessKey, secretKey);
                return new AmazonS3Client(credentials, s3Config);
            }

            return new AmazonS3Client(s3Config);
        });
        builder.Services.AddTransient<IAwsMediaService, Panacee.Sigma.Infrastructure.Services.Media.AwsS3MediaService>();

        builder.Services.AddSingleton<Panacee.Sigma.Infrastructure.rabbitmq.RabbitMqConnection>();
        builder.Services.AddTransient<IMediaPublisher, Panacee.Sigma.Infrastructure.rabbitmq.MediaPublisher>();
        builder.Services.AddTransient<INotificationQueueService, Panacee.Sigma.Infrastructure.rabbitmq.NotificationQueueService>();

        builder.Services.AddHttpClient<Panacee.Sigma.Infrastructure.Services.Payments.RazorpayPaymentGateway>();
        builder.Services.AddScoped<IPaymentGateway>(sp =>
        {
            var config = sp.GetRequiredService<IConfiguration>();
            var env = sp.GetRequiredService<IHostEnvironment>();
            var keySecret = config["Razorpay:KeySecret"];

            if ((env.IsDevelopment() || env.IsEnvironment("Testing")) && string.IsNullOrWhiteSpace(keySecret))
            {
                return new Panacee.Sigma.Infrastructure.Services.Payments.MockPaymentGateway();
            }

            return sp.GetRequiredService<Panacee.Sigma.Infrastructure.Services.Payments.RazorpayPaymentGateway>();
        });

        builder.Services.AddHostedService<Panacee.Sigma.Infrastructure.Services.Growth.ReplenishmentReminderService>();

        builder.Services.AddHttpClient<Panacee.Sigma.Infrastructure.Services.Search.MeilisearchCatalogSearchService>();
        builder.Services.AddScoped<Panacee.Sigma.Infrastructure.Services.Search.EfCatalogSearchService>();
        builder.Services.AddScoped<ISearchService>(sp =>
        {
            var config = sp.GetRequiredService<IConfiguration>();
            var provider = config["Search:Provider"];
            return string.Equals(provider, "Meilisearch", StringComparison.OrdinalIgnoreCase)
                ? sp.GetRequiredService<Panacee.Sigma.Infrastructure.Services.Search.MeilisearchCatalogSearchService>()
                : sp.GetRequiredService<Panacee.Sigma.Infrastructure.Services.Search.EfCatalogSearchService>();
        });

        builder.Services.AddAuthorization(options =>
        {
            options.AddPolicy(Policies.CanPurge, policy => policy.RequireRole(Roles.Administrator));

            // Marketplace policies
            options.AddPolicy(Policies.SellerApprove, policy => policy.RequireRole(Roles.Administrator, Roles.Ops));
            options.AddPolicy(Policies.SellerSuspend, policy => policy.RequireRole(Roles.Administrator, Roles.Ops));
            options.AddPolicy(Policies.ProductModerate, policy => policy.RequireRole(Roles.Administrator, Roles.Ops, Roles.SupportAgent));
            options.AddPolicy(Policies.OrderViewAll, policy => policy.RequireRole(Roles.Administrator, Roles.Ops, Roles.SupportAgent));
            options.AddPolicy(Policies.OrderRefund, policy => policy.RequireRole(Roles.Administrator, Roles.Ops));
            options.AddPolicy(Policies.SettlementRun, policy => policy.RequireRole(Roles.Administrator, Roles.Ops));
            options.AddPolicy(Policies.SettlementApprove, policy => policy.RequireRole(Roles.Administrator, Roles.Ops));
            options.AddPolicy(Policies.SectorConfigure, policy => policy.RequireRole(Roles.Administrator, Roles.Ops));
            options.AddPolicy(Policies.FeatureFlagManage, policy => policy.RequireRole(Roles.Administrator));
            options.AddPolicy(Policies.IsApprovedSeller, policy => policy.RequireRole(Roles.Seller, Roles.SellerStaff));
        });
    }
}
