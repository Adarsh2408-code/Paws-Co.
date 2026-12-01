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

            // SQL Server: connection strings use Server= and/or Initial Catalog=.
            // Do not use Data Source= here — that pattern matches SQLite and would mis-route.
            var cs = connectionString ?? string.Empty;
            var csLower = cs.ToLowerInvariant();

            if (csLower.Contains("server=") || csLower.Contains("initial catalog="))
            {
                options.UseSqlServer(connectionString, sql =>
                {
                    sql.EnableRetryOnFailure(
                        maxRetryCount: 6,
                        maxRetryDelay: TimeSpan.FromSeconds(30),
                        errorNumbersToAdd: null);
                    sql.CommandTimeout(120);
                });
            }
            else
            {
                options.UseSqlite(connectionString);
            }

            options.ConfigureWarnings(warnings => warnings.Ignore(RelationalEventId.PendingModelChangesWarning));
        });

#if (UseAspire)
        builder.EnrichSqlServerDbContext<ApplicationDbContext>();
#endif

        builder.Services.AddScoped<IApplicationDbContext>(provider => provider.GetRequiredService<ApplicationDbContext>());

        builder.Services.AddScoped<ApplicationDbContextInitialiser>();
        
        builder.Services.PostConfigure<IdentityOptions>(options =>
        {
            options.Password.RequireDigit = false;
            options.Password.RequireLowercase = false;
            options.Password.RequireNonAlphanumeric = false;
            options.Password.RequireUppercase = false;
            options.Password.RequiredLength = 6;
            options.Password.RequiredUniqueChars = 0;
        });

#if (UseApiOnly)
        builder.Services.AddAuthentication()
            .AddBearerToken(IdentityConstants.BearerScheme);

        builder.Services.AddAuthorizationBuilder();

        builder.Services
            .AddIdentityCore<ApplicationUser>(options =>
            {
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.Password.RequiredLength = 6;
                options.Password.RequiredUniqueChars = 0;
            })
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
            .AddIdentityCore<ApplicationUser>(options =>
            {
                options.Password.RequireDigit = false;
                options.Password.RequireLowercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = false;
                options.Password.RequiredLength = 6;
                options.Password.RequiredUniqueChars = 0;
            })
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

        builder.Services.AddSingleton<IChatService, Panacee.Sigma.Infrastructure.Services.Chat.EjabberdPollChatService>();
        builder.Services.AddSingleton<IGroupMembershipEventPublisher, Panacee.Sigma.Infrastructure.Services.Chat.InMemoryGroupMembershipEventPublisher>();
        builder.Services.AddScoped<IGroupMembershipService, Panacee.Sigma.Infrastructure.Services.Chat.GroupMembershipService>();
        builder.Services.AddSingleton<IAmazonS3>(_ =>
        {
            var regionName = builder.Configuration["AwsS3:Region"] ?? "eu-north-1";
            var region = RegionEndpoint.GetBySystemName(regionName);
            var accessKey = builder.Configuration["AwsS3:AccessKey"];
            var secretKey = builder.Configuration["AwsS3:SecretKey"];

            if (!string.IsNullOrWhiteSpace(accessKey) && !string.IsNullOrWhiteSpace(secretKey))
            {
                var credentials = new BasicAWSCredentials(accessKey, secretKey);
                return new AmazonS3Client(credentials, region);
            }

            return new AmazonS3Client(region);
        });
        builder.Services.AddTransient<IAwsMediaService, Panacee.Sigma.Infrastructure.Services.Media.AwsS3MediaService>();
        builder.Services.AddTransient<IImageKitService, Panacee.Sigma.Infrastructure.Services.Media.ImageKitService>();

        builder.Services.AddHttpClient<IEjabberdService, Panacee.Sigma.Infrastructure.Ejabberd.EjabberdService>()
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
            {
                ServerCertificateCustomValidationCallback = HttpClientHandler.DangerousAcceptAnyServerCertificateValidator
            });

        builder.Services.AddSingleton<Panacee.Sigma.Infrastructure.rabbitmq.RabbitMqConnection>();
        builder.Services.AddTransient<IMediaPublisher, Panacee.Sigma.Infrastructure.rabbitmq.MediaPublisher>();
        builder.Services.AddTransient<Panacee.Sigma.Infrastructure.rabbitmq.MediaConsumer>();
        builder.Services.AddTransient<INotificationQueueService, Panacee.Sigma.Infrastructure.rabbitmq.NotificationQueueService>();

        builder.Services.AddAuthorization(options =>
            options.AddPolicy(Policies.CanPurge, policy => policy.RequireRole(Roles.Administrator)));
    }
}
