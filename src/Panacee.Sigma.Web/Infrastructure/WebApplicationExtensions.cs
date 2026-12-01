using System.Reflection;

namespace Panacee.Sigma.Web.Infrastructure;

public static class WebApplicationExtensions
{
    private static RouteGroupBuilder MapGroup(this WebApplication app, EndpointGroupBase group)
    {
        var groupName = group.GroupName ?? group.GetType().Name;

        return app
            .MapGroup($"/api/{groupName}")
            .WithTags(groupName)
            .AddEndpointFilter<ApiResponseEnvelopeFilter>();
    }

    public static WebApplication MapEndpoints(this WebApplication app)
    {
        var endpointGroupType = typeof(EndpointGroupBase);

        var assembly = typeof(Program).Assembly;

        var endpointGroupTypes = assembly.GetTypes()
            .Where(t => t.IsSubclassOf(endpointGroupType) && !t.IsAbstract);

        var logPath = Path.Combine(Directory.GetCurrentDirectory(), "discovery_log.txt");
        using var sw = File.AppendText(logPath);
        sw.WriteLine($"--- Discovery at {DateTime.Now} ---");
        sw.WriteLine($"Assembly: {assembly.FullName}");
        sw.WriteLine($"Found {endpointGroupTypes.Count()} types subclassing EndpointGroupBase.");

        foreach (var type in endpointGroupTypes)
        {
            sw.WriteLine($"Mapping group: {type.FullName}");
            if (Activator.CreateInstance(type) is EndpointGroupBase instance)
            {
                instance.Map(app.MapGroup(instance));
            }
        }

        return app;
    }
}
