using Microsoft.AspNetCore.Mvc;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using Panacee.Sigma.Web.Infrastructure;

namespace Panacee.Sigma.Web.Endpoints;

public class Notifications : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapPost(Enqueue, "").RequireAuthorization();
        groupBuilder.MapGet(Consume, "{userId}").RequireAuthorization();
    }

    [EndpointName(nameof(Enqueue))]
    [EndpointSummary("Queue a notification to the receiver (RabbitMQ)")]
    public async Task<IResult> Enqueue(
        INotificationQueueService queue,
        IUser user,
        [FromBody] NotificationMessageDto body,
        ILogger<Notifications> logger,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(user.Id))
            return TypedResults.Unauthorized();

        if (string.IsNullOrWhiteSpace(body.Message) || string.IsNullOrWhiteSpace(body.ReceiverId))
            return TypedResults.BadRequest("message and receiverId are required.");

        try
        {
            body.ReceiverId = body.ReceiverId.Trim();
            body.SenderId = user.Id;
            await queue.PublishAsync(body, cancellationToken);
            return TypedResults.Ok(new
            {
                message = "Notification queued to RabbitMQ",
                receiverId = body.ReceiverId
            });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to publish notification to RabbitMQ");
            return TypedResults.Problem(detail: ex.Message, title: "RabbitMQ publish failed");
        }
    }

    [EndpointName(nameof(Consume))]
    [EndpointSummary("Fetch and remove pending notifications for a user (RabbitMQ basic get + ack)")]
    public async Task<IResult> Consume(
        INotificationQueueService queue,
        IUser user,
        [FromRoute] string userId,
        [FromQuery] int? max,
        ILogger<Notifications> logger,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(user.Id))
            return TypedResults.Unauthorized();
        if (!string.Equals(userId, user.Id, StringComparison.Ordinal))
            return TypedResults.Forbid();

        var limit = max is null or < 1 ? 50 : Math.Min(max.Value, 200);

        try
        {
            var items = await queue.ConsumeForUserAsync(userId, limit, cancellationToken);
            return TypedResults.Ok(new { count = items.Count, notifications = items });
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to consume notifications from RabbitMQ for {UserId}", userId);
            return TypedResults.Problem(detail: ex.Message, title: "RabbitMQ consume failed");
        }
    }
}
