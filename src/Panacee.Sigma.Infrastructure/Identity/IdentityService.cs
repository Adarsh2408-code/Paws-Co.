using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Panacee.Sigma.Infrastructure.Identity;

public class IdentityService : IIdentityService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IUserClaimsPrincipalFactory<ApplicationUser> _userClaimsPrincipalFactory;
    private readonly IAuthorizationService _authorizationService;
    private readonly IEmailSender _emailSender;

    public IdentityService(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        IUserClaimsPrincipalFactory<ApplicationUser> userClaimsPrincipalFactory,
        IAuthorizationService authorizationService,
        IEmailSender emailSender)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _userClaimsPrincipalFactory = userClaimsPrincipalFactory;
        _authorizationService = authorizationService;
        _emailSender = emailSender;
    }

    public async System.Threading.Tasks.Task<string?> GetUserNameAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId);

        return user?.UserName;
    }

    public async System.Threading.Tasks.Task<string?> GetEmailAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId);

        return user?.Email;
    }

    public async System.Threading.Tasks.Task<(Panacee.Sigma.Application.Common.Models.Result Result, string UserId)> CreateUserAsync(string userName, string password)
    {
        var user = new ApplicationUser
        {
            UserName = userName,
            Email = userName,
        };

        var result = await _userManager.CreateAsync(user, password);

        return (result.ToApplicationResult(), user.Id);
    }

    public async System.Threading.Tasks.Task<bool> IsInRoleAsync(string userId, string role)
    {
        var user = await _userManager.FindByIdAsync(userId);

        return user != null && await _userManager.IsInRoleAsync(user, role);
    }

    public async System.Threading.Tasks.Task<bool> AuthorizeAsync(string userId, string policyName)
    {
        var user = await _userManager.FindByIdAsync(userId);

        if (user == null)
        {
            return false;
        }

        var principal = await _userClaimsPrincipalFactory.CreateAsync(user);

        var result = await _authorizationService.AuthorizeAsync(principal, policyName);

        return result.Succeeded;
    }

    private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, string> _pendingOtps = new();

    public async System.Threading.Tasks.Task<bool> SendEmailOtpAsync(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        
        string otp;
        if (user == null)
        {
            // For new registrations, generate a manual 6-digit OTP
            otp = new Random().Next(100000, 999999).ToString();
            _pendingOtps[email] = otp;
        }
        else
        {
            // For existing users, use Identity token provider
            otp = await _userManager.GenerateUserTokenAsync(user, "OtpEmailProvider", "EmailConfirmation");
        }

        await _emailSender.SendEmailAsync(email, "Your Verification Code",
            $"<h1>Confirm your email</h1><p>Your 6-digit code is: <strong>{otp}</strong></p>");

        return true;
    }

    public async System.Threading.Tasks.Task<bool> VerifyEmailOtpAsync(string email, string code)
    {
        var user = await _userManager.FindByEmailAsync(email);
        
        if (user == null)
        {
            // Check pending OTPs for new users
            if (_pendingOtps.TryGetValue(email, out var storedCode) && storedCode == code)
            {
                _pendingOtps.TryRemove(email, out _);
                return true;
            }
            return false;
        }

        // Standard verification for existing users
        var isValid = await _userManager.VerifyUserTokenAsync(user, "OtpEmailProvider", "EmailConfirmation", code);

        if (isValid)
        {
            user.EmailConfirmed = true;
            var result = await _userManager.UpdateAsync(user);
            return result.Succeeded;
        }

        return false;
    }

    public async System.Threading.Tasks.Task<bool> ForgotPasswordOtpAsync(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null) return false;

        var otp = await _userManager.GenerateUserTokenAsync(user, "OtpEmailProvider", "ForgotPassword");

        await _emailSender.SendEmailAsync(user.Email!, "Reset Your Password",
            $"<h1>Reset Your Password</h1><p>Your 6-digit verification code is: <strong>{otp}</strong></p>");

        return true;
    }

    public async System.Threading.Tasks.Task<bool> ResetPasswordWithOtpAsync(string email, string code, string newPassword)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null) return false;

        var isValid = await _userManager.VerifyUserTokenAsync(user, "OtpEmailProvider", "ForgotPassword", code);

        if (isValid)
        {
            var resetToken = await _userManager.GeneratePasswordResetTokenAsync(user);
            var result = await _userManager.ResetPasswordAsync(user, resetToken, newPassword);
            return result.Succeeded;
        }

        return false;
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> ChangePasswordAsync(string userId, string currentPassword, string newPassword)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user == null)
            return Panacee.Sigma.Application.Common.Models.Result.Failure(new[] { "User not found." });

        var result = await _userManager.ChangePasswordAsync(user, currentPassword, newPassword);
        return result.ToApplicationResult();
    }

    public async System.Threading.Tasks.Task<bool> CheckPasswordAsync(string userId, string password)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user == null) return false;
        return await _userManager.CheckPasswordAsync(user, password);
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> SetUserNameAsync(string userId, string newUserName)
    {
        var user = await _userManager.FindByIdAsync(userId);
        if (user == null)
            return Panacee.Sigma.Application.Common.Models.Result.Failure(new[] { "User not found." });

        var result = await _userManager.SetUserNameAsync(user, newUserName);
        return result.ToApplicationResult();
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> DeleteUserAsync(string userId)
    {
        var user = await _userManager.FindByIdAsync(userId);

        return user != null ? await DeleteUserAsync(user) : Panacee.Sigma.Application.Common.Models.Result.Success();
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> DeleteUserAsync(ApplicationUser user)
    {
        var result = await _userManager.DeleteAsync(user);

        return result.ToApplicationResult();
    }
    private async Task<ApplicationUser?> FindUserAsync(string identifier)
        {
        if (string.IsNullOrEmpty(identifier)) return null;

        var user = await _userManager.FindByIdAsync(identifier);
        if (user != null) return user;

        user = await _userManager.FindByEmailAsync(identifier);
        if (user != null) return user;

        return await _userManager.FindByNameAsync(identifier);
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> AddToRoleAsync(string userId, string role)
    {
        var user = await FindUserAsync(userId);
        if (user == null) return Panacee.Sigma.Application.Common.Models.Result.Failure(new[] { "User not found." });

        var result = await _userManager.AddToRoleAsync(user, role);
        return result.ToApplicationResult();
    }
    public async System.Threading.Tasks.Task<System.Collections.Generic.IList<string>> GetRolesAsync(string userId)
    {
        var user = await FindUserAsync(userId);
        if (user == null) return new System.Collections.Generic.List<string>();

        return await _userManager.GetRolesAsync(user);
    }
    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> CreateRoleAsync(string roleName)
    {
        var role = new IdentityRole(roleName);
        var result = await _roleManager.CreateAsync(role);
        return result.ToApplicationResult();
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> RemoveFromRoleAsync(string userId, string role)
    {
        var user = await FindUserAsync(userId);
        if (user == null) return Panacee.Sigma.Application.Common.Models.Result.Failure(new[] { "User not found." });

        var result = await _userManager.RemoveFromRoleAsync(user, role);
        return result.ToApplicationResult();
    }

    public async System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> UpdateUserRolesAsync(string userId, System.Collections.Generic.IEnumerable<string> roles)
    {
        var user = await FindUserAsync(userId);
        if (user == null) return Panacee.Sigma.Application.Common.Models.Result.Failure(new[] { "User not found." });

        var currentRoles = await _userManager.GetRolesAsync(user);
        var result = await _userManager.RemoveFromRolesAsync(user, currentRoles);
        if (!result.Succeeded) return result.ToApplicationResult();

        result = await _userManager.AddToRolesAsync(user, roles);
        return result.ToApplicationResult();
    }
}
