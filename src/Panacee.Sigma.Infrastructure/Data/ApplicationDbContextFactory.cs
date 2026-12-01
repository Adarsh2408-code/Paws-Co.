using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace Panacee.Sigma.Infrastructure.Data;

/// <summary>
/// EF Core CLI only. Connection order: env <c>ConnectionStrings__Panacee_SigmaDb</c>,
/// then <c>Panacee.Sigma.Web/appsettings*.json</c> (so <c>Initial Catalog=Sigma</c> matches your app),
/// then LocalDB fallback.
/// </summary>
public class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Panacee_SigmaDb");
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            var webRoot = ResolveWebProjectDirectory();
            var config = new ConfigurationBuilder()
                .SetBasePath(webRoot)
                .AddJsonFile("appsettings.json", optional: false)
                .AddJsonFile("appsettings.Development.json", optional: true)
                .AddEnvironmentVariables()
                .Build();
            connectionString = config.GetConnectionString("Panacee.SigmaDb");
        }

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            connectionString =
                "Server=(localdb)\\mssqllocaldb;Database=Sigma;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True";
        }

        var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>();
        optionsBuilder.UseSqlServer(connectionString);
        return new ApplicationDbContext(optionsBuilder.Options);
    }

    private static string ResolveWebProjectDirectory()
    {
        var dir = new DirectoryInfo(Directory.GetCurrentDirectory());
        while (dir is not null)
        {
            foreach (var relative in new[] { "Panacee.Sigma.Web", Path.Combine("src", "Panacee.Sigma.Web") })
            {
                var candidate = Path.Combine(dir.FullName, relative);
                if (File.Exists(Path.Combine(candidate, "appsettings.json")))
                    return candidate;
            }

            dir = dir.Parent;
        }

        throw new InvalidOperationException(
            "Panacee.Sigma.Web/appsettings.json not found from current directory. " +
            "Run dotnet ef from the repo root, or set environment variable ConnectionStrings__Panacee_SigmaDb.");
    }
}
