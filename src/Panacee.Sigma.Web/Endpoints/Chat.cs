using System.Text.Json.Serialization;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Ejabberd.Commands.ChangePassword;
using Panacee.Sigma.Application.Ejabberd.Commands.CreateRoom;
using Panacee.Sigma.Application.Ejabberd.Commands.DestroyRoom;
using Panacee.Sigma.Application.Ejabberd.Commands.RegisterUser;
using Panacee.Sigma.Application.Ejabberd.Commands.SendMessage;
using Panacee.Sigma.Application.Ejabberd.Commands.SetRoomAffiliation;
using Panacee.Sigma.Application.Ejabberd.Commands.AddContact;
using MediatR;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Identity.Client;

namespace Panacee.Sigma.Web.Endpoints;

public class Chat : EndpointGroupBase
{    
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        // Ejabberd Endpoints (with suffix)
        groupBuilder.MapPost(Register, "register-ejabberd");
        groupBuilder.MapPost(ChangeEjabberdPassword, "change-password-ejabberd");
        groupBuilder.MapPost(EjabberdPostMessage, "message-ejabberd");
        groupBuilder.MapPost(AddContact, "add-contact-ejabberd");
        
        // Group (MUC) Management (with suffix)
        groupBuilder.MapPost(CreateRoom, "create-group-ejabberd");
        groupBuilder.MapPost(AddMember, "add-member-ejabberd");
        groupBuilder.MapPost(KickMember, "kick-member-ejabberd");
        groupBuilder.MapPost(DeleteRoom, "delete-group-ejabberd");
        groupBuilder.MapPost(SetRoomAffiliation, "set_room_affiliation");
        groupBuilder.MapGet(GetRegisteredUsers, "registered-users-ejabberd");
        groupBuilder.MapGet(GetMyGroups, "groups");
        groupBuilder.MapPost(JoinGroup, "groups/join");
        groupBuilder.MapPost(LeaveGroup, "groups/leave");
        groupBuilder.MapPost(AssignGroup, "groups/assign");
        groupBuilder.MapGet(GetGroupMembershipEvents, "group-membership/events");

        // Mobile poll + legacy send (Ejabberd only; no server XMPP client)
        groupBuilder.MapPost(Connect, "connect");
        groupBuilder.MapPost(SendMessage, "send");
        groupBuilder.MapPost(SendImage, "send-image").DisableAntiforgery();
        groupBuilder.MapGet(GetMessages, "messages");
    }
    [EndpointSummary("Register New User (Ejabberd)")]
    [ProducesResponseType(typeof(RegisterResponse), StatusCodes.Status200OK)]
    public async Task<IResult> Register(ISender sender, [FromBody] RegisterReqBody req)
    {
        try
        {
            // We dispatch the command directly. 
            // The handler only calls Ejabberd and does not check the local DB.
            var command = new RegisterUserCommand(req.Username, req.Password);

            bool success = await sender.Send(command);

            return success
                ? TypedResults.Ok(new { Message = "User registered successfully." })
                : TypedResults.BadRequest(new { Message = "User registered successfully." });
        }
        catch (Exception ex)
        {
            return TypedResults.Problem(ex.Message);
        }
    }


    [EndpointSummary("Change User Password (Ejabberd)")]
    public async Task<IResult> ChangeEjabberdPassword(ISender sender, [FromBody] ChangePasswordRequest request)
    {
        try {
            bool success = await sender.Send(new ChangePasswordCommand(request.Username, request.NewPassword, request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = "Password changed successfully." }) : TypedResults.BadRequest(new { Message = "Failed to change password." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Send Message via Ejabberd")]
    public async Task<IResult> EjabberdPostMessage(ISender sender, [FromBody] SendChatRequest request)
    {
        try {
            var success = await sender.Send(new SendMessageCommand(request.FromUsername, request.ToUsername, request.subjects, request.Message, request.AdminUsername, request.AdminPassword));
            return success ? TypedResults.Ok(new { Message = "Message sent successfully" }) : TypedResults.BadRequest(new { Message = "Failed to send message via Ejabberd." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Add Contact (Roster Item) (Ejabberd)")]
    public async Task<IResult> AddContact(ISender sender, [FromBody] AddContactRequest request)
    {
        try {
            bool success = await sender.Send(new AddContactCommand(request.LocalUser, request.RemoteUser, request.Nickname, request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = $"Contact '{request.RemoteUser}' added to '{request.LocalUser}' roster." }) : TypedResults.BadRequest(new { Message = "Failed to add contact." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    // --- GROUP (MUC) ENDPOINTS ---

    [EndpointSummary("Create MUC Room (Group) (Ejabberd)")]
    public async Task<IResult> CreateRoom(ISender sender, [FromBody] CreateRoomRequest request)
    {
        try {
            bool success = await sender.Send(new CreateRoomCommand(request.RoomName, "conference", request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = $"Group '{request.RoomName}' created." }) : TypedResults.BadRequest(new { Message = "Failed to create group." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Add Member to Group (Ejabberd)")]
    public async Task<IResult> AddMember(ISender sender, [FromBody] SetMemberRequest request)
    {
        try {
            bool success = await sender.Send(new SetRoomAffiliationCommand(request.RoomName, request.UserJid, "member", "conference", request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = $"Added {request.UserJid} to group." }) : TypedResults.BadRequest(new { Message = "Failed to add member." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Kick/Remove Member from Group (Ejabberd)")]
    public async Task<IResult> KickMember(ISender sender, [FromBody] SetMemberRequest request)
    {
        try {
            bool success = await sender.Send(new SetRoomAffiliationCommand(request.RoomName, request.UserJid, "none", "conference", request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = $"Removed {request.UserJid} from group." }) : TypedResults.BadRequest(new { Message = "Failed to remove member." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Delete Group (Ejabberd)")]
    public async Task<IResult> DeleteRoom(ISender sender, [FromBody] DeleteRoomRequest request)
    {
        try {
            bool success = await sender.Send(new DestroyRoomCommand(request.RoomName, "conference", request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = $"Group '{request.RoomName}' deleted." }) : TypedResults.BadRequest(new { Message = "Failed to delete group." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Set Room Affiliation (Ejabberd)")]
    public async Task<IResult> SetRoomAffiliation(ISender sender, [FromBody] SetRoomAffiliationRequest request)
    {
        try {
            bool success = await sender.Send(new SetRoomAffiliationCommand(request.RoomName, request.UserJid, request.Affiliation, "conference", request.AdminUser, request.AdminPass));
            return success ? TypedResults.Ok(new { Message = $"Affiliation '{request.Affiliation}' set for {request.UserJid} in group '{request.RoomName}'." }) : TypedResults.BadRequest(new { Message = "Failed to set affiliation." });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Get Registered Ejabberd Users")]
    public async Task<IResult> GetRegisteredUsers(IEjabberdService ejabberdService)
    {
        try
        {
            var users = await ejabberdService.GetRegisteredUsersAsync();
            return TypedResults.Ok(users);
        }
        catch (Exception ex)
        {
            return TypedResults.Problem(ex.Message);
        }
    }

    [EndpointSummary("List MUC rooms joined by the current user")]
    public async Task<IResult> GetMyGroups(
        IUser currentUser,
        IGroupMembershipService groupMembershipService,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
        {
            return TypedResults.Unauthorized();
        }

        var groups = await groupMembershipService.GetJoinedRoomsAsync(currentUser.Id, cancellationToken);
        return TypedResults.Ok(groups);
    }

    [EndpointSummary("Join/create a MUC room for the current user")]
    public async Task<IResult> JoinGroup(
        IUser currentUser,
        IGroupMembershipService groupMembershipService,
        [FromBody] JoinGroupRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
        {
            return TypedResults.Unauthorized();
        }

        var result = await groupMembershipService.AddUserToRoomAsync(
            currentUser.Id,
            request.RoomJid,
            request.GroupName,
            cancellationToken);

        return TypedResults.Ok(result);
    }

    [EndpointSummary("Leave/remove the current user from a MUC room")]
    public async Task<IResult> LeaveGroup(
        IUser currentUser,
        IGroupMembershipService groupMembershipService,
        [FromBody] LeaveGroupRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
        {
            return TypedResults.Unauthorized();
        }

        var result = await groupMembershipService.RemoveUserFromRoomAsync(
            currentUser.Id,
            request.RoomJid,
            cancellationToken);

        return TypedResults.Ok(result);
    }

    [EndpointSummary("Assign a user to a MUC room")]
    public async Task<IResult> AssignGroup(
        IUser currentUser,
        IGroupMembershipService groupMembershipService,
        [FromBody] AssignGroupRequest request,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
        {
            return TypedResults.Unauthorized();
        }

        var targetUserId = string.IsNullOrWhiteSpace(request.UserId) ? currentUser.Id : request.UserId;
        var result = request.Action.Equals("removed", StringComparison.OrdinalIgnoreCase)
            ? await groupMembershipService.RemoveUserFromRoomAsync(targetUserId, request.RoomJid, cancellationToken)
            : await groupMembershipService.AddUserToRoomAsync(targetUserId, request.RoomJid, request.GroupName, cancellationToken);

        return TypedResults.Ok(result);
    }

    [EndpointSummary("Long-poll group_membership_updated events for the current user")]
    public async Task<IResult> GetGroupMembershipEvents(
        IUser currentUser,
        IGroupMembershipEventPublisher events,
        [FromQuery] int waitSeconds,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
        {
            return TypedResults.Unauthorized();
        }

        var timeout = TimeSpan.FromSeconds(Math.Clamp(waitSeconds <= 0 ? 25 : waitSeconds, 1, 30));
        var payload = await events.DequeueAsync(currentUser.Id, timeout, cancellationToken);
        return TypedResults.Ok(payload);
    }

    // --- Mobile session + poll queue (Ejabberd) ---

    [EndpointSummary("Upload Image and Send Ejabberd Message")]
    [RequestSizeLimit(100_000_000)]
    public async Task<IResult> SendImage(ISender sender, IAwsMediaService awsMediaService, IFormFile file, [FromForm] string toUsername, [FromForm] string fromUsername, ILogger<Chat> logger)
    {
        if (file == null || file.Length == 0) return TypedResults.BadRequest("No file uploaded.");
        if (string.IsNullOrEmpty(toUsername)) return TypedResults.BadRequest("toUsername is required.");
        try {
            await using var stream = file.OpenReadStream();
            var uploadResult = await awsMediaService.UploadMediaAsync(stream, file.FileName, "chat-images");
            
            // Send via Ejabberd
            await sender.Send(new SendMessageCommand(fromUsername, toUsername, "Image Share", $"[IMAGE]{uploadResult.Url}"));
            
            return TypedResults.Ok(new { uploadResult.Url, uploadResult.Key });
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Register with Ejabberd and acknowledge chat session (no server-side XMPP)")]
    public async Task<IResult> Connect(IChatService chatService, IEjabberdService ejabberdService, [FromBody] ConnectRequest request) {
        try { 
            // 1. Try to register user in Ejabberd if they don't exist
            // (Success means '0' which is what RegisterUserAsync returns as true)
            try {
                await ejabberdService.RegisterUserAsync(request.Username, request.Password);
            } catch { /* Ignore if already registered or error */ }

            chatService.ConnectAndLogin(request.Username, request.Password); 
            
            return TypedResults.Ok("Connected and logged in."); 
        }
        catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }

    [EndpointSummary("Send chat message as the authenticated user (Ejabberd)")]
    public async Task<IResult> SendMessage(
        ISender sender,
        IUser currentUser,
        IApplicationDbContext db,
        [FromBody] SendMessageRequest request)
    {
        try
        {
            if (string.IsNullOrEmpty(currentUser.Id))
            {
                return TypedResults.Unauthorized();
            }

            var fromProfileId = await db.UserDetails.AsNoTracking()
                .Where(u => u.UserId == currentUser.Id)
                .Select(u => u.Id)
                .FirstOrDefaultAsync();

            if (fromProfileId == 0)
            {
                return TypedResults.BadRequest(new { Message = "User profile not found." });
            }

            var ok = await sender.Send(new SendMessageCommand(
                fromProfileId.ToString(),
                request.ToUsername,
                "chat",
                request.Message));

            return ok
                ? TypedResults.Ok("Message sent.")
                : TypedResults.BadRequest(new { Message = "Failed to send message." });
        }
        catch (Exception ex)
        {
            return TypedResults.Problem(ex.Message);
        }
    }

    [EndpointName(nameof(GetMessages))]
    [EndpointSummary("Get Received Messages")]
    [EndpointDescription("Returns messages queued for the current user since the last poll (Ejabberd delivery via server enqueue).")]
    public IResult GetMessages(IChatService chatService)
    {
        try {
            var messages = chatService.GetReceivedMessages();
            return TypedResults.Ok(messages);
        } catch (Exception ex) { return TypedResults.Problem(ex.Message); }
    }
}

// Records for API Requests
//public record RegisterRequest(string Username, string Password);
public record RegisterReqBody(
    [property: JsonPropertyName("username")] string Username, 
    [property: JsonPropertyName("password")] string Password);
public record RegisterResponse(string Message);
public record ChangePasswordRequest(string Username, string NewPassword, string? AdminUser = null, string? AdminPass = null);
public record SendChatRequest(string FromUsername, string ToUsername, string subjects, string Message, string? AdminUsername = null, string? AdminPassword = null);
public record AddContactRequest(string LocalUser, string RemoteUser, string Nickname, string? AdminUser = null, string? AdminPass = null);
public record CreateRoomRequest(string RoomName, string? AdminUser = null, string? AdminPass = null);
public record SetMemberRequest(string RoomName, string UserJid, string? AdminUser = null, string? AdminPass = null);
public record SetRoomAffiliationRequest(string RoomName, string UserJid, string Affiliation, string? AdminUser = null, string? AdminPass = null);
public record DeleteRoomRequest(string RoomName, string? AdminUser = null, string? AdminPass = null);
public record JoinGroupRequest(string RoomJid, string? GroupName = null);
public record LeaveGroupRequest(string RoomJid);
public record AssignGroupRequest(string RoomJid, string? UserId = null, string? GroupName = null, string Action = "added");
public record ConnectRequest(string Username, string Password);
public record SendMessageRequest(string ToUsername, string Message);
