using Microsoft.AspNetCore.Identity;
using Panacee.Sigma.Infrastructure.Data;
using Panacee.Sigma.Infrastructure.Identity;
using Scalar.AspNetCore;
using Serilog;
using Serilog.Events;

// Configure Serilog early so startup logs are captured
Log.Logger = new LoggerConfiguration()
    .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
    .MinimumLevel.Information()
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .WriteTo.File("logs/log-.txt", rollingInterval: RollingInterval.Day, retainedFileCountLimit: 31)
    .CreateLogger();

var builder = WebApplication.CreateBuilder(new WebApplicationOptions { Args = args });
builder.Host.UseSerilog();

builder.Services.Configure<IdentityOptions>(options =>
{
    if (builder.Environment.IsDevelopment())
    {
        options.Password.RequireDigit = false;
        options.Password.RequireLowercase = false;
        options.Password.RequireNonAlphanumeric = false;
        options.Password.RequireUppercase = false;
        options.Password.RequiredLength = 6;
        options.Password.RequiredUniqueChars = 0;
    }
    else
    {
        options.Password.RequireDigit = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireNonAlphanumeric = false;
        options.Password.RequireUppercase = true;
        options.Password.RequiredLength = 10;
        options.Password.RequiredUniqueChars = 1;
        options.Lockout.AllowedForNewUsers = true;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    }
});

// Global Crash Handlers (added early to catch startup issues too)
AppDomain.CurrentDomain.UnhandledException += (sender, e) =>
{
    var ex = e.ExceptionObject as Exception;
    Console.WriteLine($"FATAL UNHANDLED EXCEPTION: {ex?.Message}");
    // We use Console.WriteLine because the logger might be disposed or not yet ready
    if (ex != null) Console.WriteLine(ex.ToString());
};

TaskScheduler.UnobservedTaskException += (sender, e) =>
{
    Console.WriteLine($"FATAL UNOBSERVED TASK EXCEPTION: {e.Exception?.Message}");
    if (e.Exception != null) Console.WriteLine(e.Exception.ToString());
    e.SetObserved();
};

// Add services to the container.
#if (UseAspire)
builder.AddServiceDefaults();
#endif

builder.WebHost.ConfigureKestrel(serverOptions =>
{
    serverOptions.Limits.MaxRequestBodySize = 524288000; // 500MB
    serverOptions.Limits.RequestHeadersTimeout = TimeSpan.FromMinutes(2);
});

builder.AddKeyVaultIfConfigured();
builder.AddApplicationServices();
builder.AddInfrastructureServices();
builder.AddWebServices();

var app = builder.Build();

// Set global exception handler
app.UseMiddleware<Panacee.Sigma.Web.Infrastructure.GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    await app.InitialiseDatabaseAsync();
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    await Panacee.Sigma.Infrastructure.Data.Seeders.MarketplaceDevSeeder.SeedAsync(db);
}
else
{
    app.UseHsts();
}

#if (!UseAspire)
app.UseHealthChecks("/health");
#endif

// In Development, let LAN clients (e.g. Expo on a device) use http://0.0.0.0:5000 without redirecting
// to HTTPS on :5001 (dev cert is not trusted on phones).
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseStaticFiles();

// 2. Routing and CORS
app.UseRouting();
app.UseCors("MyProductionPolicy");
app.UseRateLimiter();

// 3. Auth must be AFTER UseRouting and BEFORE MapEndpoints
app.UseAuthentication();
app.UseAuthorization();

// 4. Register API routes first so OpenAPI / Scalar see every endpoint (MapOpenApi scans the endpoint data source).
#if (UseAspire)
app.MapDefaultEndpoints();
#endif
app.MapEndpoints();

//app.MapIdentityApi<ApplicationUser>();
app.MapOpenApi();

app.MapScalarApiReference(options => {
    options.AddPreferredSecuritySchemes("bearerAuth")
           .AddHttpAuthentication(
               securitySchemeName: "bearerAuth", // Might be named 'scheme' or 'securitySchemeName'
               configureScheme: bearerOptions => 
               {
                   bearerOptions.Token = "YOUR_BEARER_TOKEN_HERE";
               }
           );
});



#if (!UseApiOnly)
app.MapFallbackToFile("index.html");
#endif

#if (UseApiOnly)
app.Map("/", () => Results.Redirect("/scalar"));
#endif

try 
{
    app.Logger.LogInformation("Starting Web Application...");
    app.Run();
}
catch (Exception ex)
{
    Console.WriteLine("Application start-up failed: " + ex.ToString());
    throw;
}

public partial class Program { }
