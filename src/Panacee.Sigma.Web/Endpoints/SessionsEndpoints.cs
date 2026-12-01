using Panacee.Sigma.Application.Sessions;
using Panacee.Sigma.Application.Sessions.Commands.RegisterOrTouchSession;
using Panacee.Sigma.Application.Sessions.Commands.RevokeMySession;
using Panacee.Sigma.Application.Sessions.Queries.GetMySessions;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using MediatR;

namespace Panacee.Sigma.Web.Endpoints;

public class SessionsEndpoints : EndpointGroupBase
{
    public override string GroupName => "Sessions";

    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(RegisterOrTouchSession, "me/register").RequireAuthorization();
        groupBuilder.MapGet(GetMySessions, "me").RequireAuthorization();
        groupBuilder.MapDelete(RevokeSession, "{sessionId:guid}").RequireAuthorization();
    }

    [EndpointName(nameof(RegisterOrTouchSession))]
    [EndpointSummary("Register or refresh this device session")]
    public async Task<Ok<SessionRegistrationDto>> RegisterOrTouchSession(
        ISender sender,
        HttpContext httpContext,
        [FromBody] RegisterSessionRequest? body)
    {
        var ip = httpContext.Connection.RemoteIpAddress?.ToString();
        var dto = await sender.Send(new RegisterOrTouchSessionCommand(
            body?.ClientDeviceId,
            body?.DeviceLabel,
            ip));
        return TypedResults.Ok(dto);
    }

    [EndpointName(nameof(GetMySessions))]
    [EndpointSummary("List my active sessions")]
    public async Task<Ok<IReadOnlyList<UserSessionDto>>> GetMySessions(ISender sender)
    {
        var list = await sender.Send(new GetMySessionsQuery());
        return TypedResults.Ok(list);
    }

    [EndpointName(nameof(RevokeSession))]
    [EndpointSummary("Revoke a session")]
    public async Task<NoContent> RevokeSession(ISender sender, Guid sessionId)
    {
        await sender.Send(new RevokeMySessionCommand(sessionId));
        return TypedResults.NoContent();
    }
}

public record RegisterSessionRequest(string? ClientDeviceId, string? DeviceLabel);
