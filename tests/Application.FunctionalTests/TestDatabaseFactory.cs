namespace Panacee.Sigma.Application.FunctionalTests;

public static class TestDatabaseFactory
{
    public static async Task<ITestDatabase> CreateAsync()
    {
        // In-memory SQLite + EnsureCreated (see SqliteTestDatabase). For SQL Server in Docker, use SqlTestcontainersTestDatabase.
        var database = new SqliteTestDatabase();

        await database.InitialiseAsync();

        return database;
    }
}
