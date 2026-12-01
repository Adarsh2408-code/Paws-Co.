using Panacee.Sigma.Application.AuditLogs;
using Panacee.Sigma.Application.AuditLogs.Commands.CreateAuditLog;
using Panacee.Sigma.Application.AuditLogs.Queries.GetAuditLogs;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class AuditLogs : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetAuditLogsEndpoint, "").RequireAuthorization();
        groupBuilder.MapPost(CreateAuditLogEndpoint, "").RequireAuthorization();
    }

    [EndpointName(nameof(GetAuditLogsEndpoint))]
    public async Task<Ok<List<AuditLogDto>>> GetAuditLogsEndpoint(
        ISender sender,
        [FromQuery] string? actorUserId,
        [FromQuery] string? entityType,
        [FromQuery] AuditLogLevel? level,
        [FromQuery] int take = 100)
    {
        var result = await sender.Send(new GetAuditLogsQuery
        {
            ActorUserId = actorUserId,
            EntityType = entityType,
            Level = level,
            Take = take
        });

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(CreateAuditLogEndpoint))]
    public async Task<Created<int>> CreateAuditLogEndpoint(ISender sender, [FromBody] CreateAuditLogCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/api/AuditLogs/{id}", id);
    }
}
