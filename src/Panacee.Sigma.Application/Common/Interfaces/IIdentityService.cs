using Panacee.Sigma.Application.Common.Models;

namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IIdentityService
{
    System.Threading.Tasks.Task<string?> GetUserNameAsync(string userId);
    
    System.Threading.Tasks.Task<string?> GetEmailAsync(string userId);

    System.Threading.Tasks.Task<bool> IsInRoleAsync(string userId, string role);

    System.Threading.Tasks.Task<bool> AuthorizeAsync(string userId, string policyName);

    System.Threading.Tasks.Task<(Panacee.Sigma.Application.Common.Models.Result Result, string UserId)> CreateUserAsync(string userName, string password);

    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> DeleteUserAsync(string userId);

    System.Threading.Tasks.Task<bool> SendEmailOtpAsync(string email);

    System.Threading.Tasks.Task<bool> VerifyEmailOtpAsync(string email, string code);

    System.Threading.Tasks.Task<bool> ForgotPasswordOtpAsync(string email);

    System.Threading.Tasks.Task<bool> ResetPasswordWithOtpAsync(string email, string code, string newPassword);

    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> ChangePasswordAsync(string userId, string currentPassword, string newPassword);

    System.Threading.Tasks.Task<bool> CheckPasswordAsync(string userId, string password);

    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> SetUserNameAsync(string userId, string newUserName);

    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> AddToRoleAsync(string userId, string role);
    System.Threading.Tasks.Task<System.Collections.Generic.IList<string>> GetRolesAsync(string userId);
    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> CreateRoleAsync(string roleName);
    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> RemoveFromRoleAsync(string userId, string role);
    System.Threading.Tasks.Task<Panacee.Sigma.Application.Common.Models.Result> UpdateUserRolesAsync(string userId, System.Collections.Generic.IEnumerable<string> roles);
}
