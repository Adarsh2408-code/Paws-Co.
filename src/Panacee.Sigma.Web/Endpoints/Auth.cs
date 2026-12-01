using Panacee.Sigma.Application.Auth.Commands;
using Panacee.Sigma.Application.OTP.Command;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Infrastructure.Identity;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;

namespace Panacee.Sigma.Web.Endpoints;

public class Auth : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapIdentityApi<ApplicationUser>()
            .RequireRateLimiting("auth-credentials");

        groupBuilder.MapPost(Logout, "logout").RequireAuthorization();
        groupBuilder.MapPost(LogoutAll, "logout-all").RequireAuthorization();

        groupBuilder.MapPost(SendOtp, "send-otp").RequireRateLimiting("auth-otp");
        groupBuilder.MapPost(VerifyOtp, "verify-otp").RequireRateLimiting("auth-otp");
        groupBuilder.MapPost(ForgotPassword, "forgot-password").RequireRateLimiting("auth-recovery");
        groupBuilder.MapPost(ResetPassword, "reset-password").RequireRateLimiting("auth-recovery");
        groupBuilder.MapPost(ChangeAccountPassword, "change-password").RequireAuthorization();
        groupBuilder.MapPost(SendPasswordResetOtpForCurrentUser, "me/password-reset-otp").RequireAuthorization();
        groupBuilder.MapPost(ResetPasswordWithOtpForCurrentUser, "me/password-reset-otp/confirm").RequireAuthorization();
    }


    [EndpointName(nameof(Logout))]
    [EndpointSummary("Log out")]
    [EndpointDescription("Logs out the current user by clearing the authentication cookie.")]
    public async Task<Results<Ok, UnauthorizedHttpResult>> Logout(SignInManager<ApplicationUser> signInManager, [FromBody] object empty)
    {
        if (empty != null)
        {
            await signInManager.SignOutAsync();
            return TypedResults.Ok();
        }

        return TypedResults.Unauthorized();
    }

    [EndpointName(nameof(LogoutAll))]
    [EndpointSummary("Log out all sessions")]
    [EndpointDescription("Rotates the user security stamp so issued bearer tokens are invalidated on validation (logout everywhere).")]
    public async Task<Results<Ok, UnauthorizedHttpResult>> LogoutAll(
        UserManager<ApplicationUser> userManager,
        IUser currentUser)
    {
        if (string.IsNullOrEmpty(currentUser.Id))
        {
            return TypedResults.Unauthorized();
        }

        var user = await userManager.FindByIdAsync(currentUser.Id);
        if (user != null)
        {
            await userManager.UpdateSecurityStampAsync(user);
        }

        return TypedResults.Ok();
    }

    [EndpointName(nameof(SendOtp))]
    [EndpointSummary("Send Email OTP")]
    [EndpointDescription("Generates and sends a 6-digit verification code to the specified email address.")]
    public async Task<IResult> SendOtp(ISender sender, [FromBody] SendEmailOtpCommand command, ILogger<Auth> logger)
    {
        logger.LogInformation("SendOtp endpoint called for {Email}", command.Email);
        try
        {
            var result = await sender.Send(command);
            logger.LogInformation("SendOtp command result: {Result}", result);
            return TypedResults.Ok(result);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error occurred in SendOtp endpoint");
            throw;
        }
    }

    [EndpointName(nameof(VerifyOtp))]
    [EndpointSummary("Verify Email OTP")]
    [EndpointDescription("Verifies the 6-digit code sent to the specified email address.")]
    public async Task<IResult> VerifyOtp(ISender sender, [FromBody] VerifyEmailOtpCommand command, ILogger<Auth> logger)
    {
        try
        {
            var result = await sender.Send(command);
            return TypedResults.Ok(result);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error occurred in VerifyOtp endpoint");
            throw;
        }
    }

    [EndpointName(nameof(ForgotPassword))]
    [EndpointSummary("Forgot Password OTP")]
    [EndpointDescription("Starts the forgot password flow by sending a 6-digit OTP to the user's email.")]
    public async Task<IResult> ForgotPassword(ISender sender, [FromBody] ForgotPasswordOtpCommand command, ILogger<Auth> logger)
    {
        logger.LogInformation("ForgotPassword endpoint called for {Email}", command.Email);
        try
        {
            var result = await sender.Send(command);
            return TypedResults.Ok(result);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error occurred in ForgotPassword endpoint");
            throw;
        }
    }

    [EndpointName(nameof(ResetPassword))]
    [EndpointSummary("Reset Password with OTP")]
    [EndpointDescription("Resets the user's password using the 6-digit OTP sent to their email.")]
    public async Task<IResult> ResetPassword(ISender sender, [FromBody] ResetPasswordWithOtpCommand command, ILogger<Auth> logger)
    {
        logger.LogInformation("ResetPassword endpoint called for {Email}", command.Email);
        try
        {
            var result = await sender.Send(command);
            return TypedResults.Ok(result);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error occurred in ResetPassword endpoint");
            throw;
        }
    }

    public async Task<Ok> ChangeAccountPassword(ISender sender, [FromBody] AccountChangePasswordRequest body)
    {
        await sender.Send(new ChangePasswordCommand(body.CurrentPassword, body.NewPassword));
        return TypedResults.Ok();
    }

    public async Task<Ok> SendPasswordResetOtpForCurrentUser(ISender sender)
    {
        await sender.Send(new SendPasswordResetOtpForCurrentUserCommand());
        return TypedResults.Ok();
    }

    public async Task<Ok> ResetPasswordWithOtpForCurrentUser(ISender sender, [FromBody] AccountResetPasswordWithOtpRequest body)
    {
        await sender.Send(new ResetPasswordWithOtpForCurrentUserCommand(body.Code, body.NewPassword));
        return TypedResults.Ok();
    }
}

public record AccountChangePasswordRequest(string CurrentPassword, string NewPassword);

public record AccountResetPasswordWithOtpRequest(string Code, string NewPassword);
