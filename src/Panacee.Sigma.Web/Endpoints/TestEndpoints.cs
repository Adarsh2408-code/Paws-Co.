using Panacee.Sigma.Web.Infrastructure;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Panacee.Sigma.Web.Endpoints;

public class TestEndpoints : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(Ping, "ping");
    }

    public Ok<string> Ping()
    {
        return TypedResults.Ok("Test is live");
    }
}
