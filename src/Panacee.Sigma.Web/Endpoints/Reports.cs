using Panacee.Sigma.Application.Reports;
using Panacee.Sigma.Application.Reports.Commands.CreateReport;
using Panacee.Sigma.Application.Reports.Commands.UpdateReportStatus;
using Panacee.Sigma.Application.Reports.Queries.GetReports;
using Panacee.Sigma.Domain.Enums;
using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class Reports : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetReportsEndpoint, "").RequireAuthorization();
        groupBuilder.MapPost(CreateReportEndpoint, "").RequireAuthorization();
        groupBuilder.MapPatch(UpdateReportStatusEndpoint, "{id:int}/status").RequireAuthorization();
    }

    [EndpointName(nameof(GetReportsEndpoint))]
    public async Task<Ok<List<ReportDto>>> GetReportsEndpoint(
        ISender sender,
        [FromQuery] ReportStatus? status,
        [FromQuery] ReportTargetType? targetType,
        [FromQuery] string? reporterUserId,
        [FromQuery] int take = 100)
    {
        var result = await sender.Send(new GetReportsQuery
        {
            Status = status,
            TargetType = targetType,
            ReporterUserId = reporterUserId,
            Take = take
        });

        return TypedResults.Ok(result);
    }

    [EndpointName(nameof(CreateReportEndpoint))]
    public async Task<Created<int>> CreateReportEndpoint(ISender sender, [FromBody] CreateReportCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/api/Reports/{id}", id);
    }

    [EndpointName(nameof(UpdateReportStatusEndpoint))]
    public async Task<Results<NoContent, BadRequest>> UpdateReportStatusEndpoint(
        ISender sender,
        [FromRoute] int id,
        [FromBody] UpdateReportStatusCommand command)
    {
        if (id != command.Id)
        {
            return TypedResults.BadRequest();
        }

        await sender.Send(command);
        return TypedResults.NoContent();
    }
}
