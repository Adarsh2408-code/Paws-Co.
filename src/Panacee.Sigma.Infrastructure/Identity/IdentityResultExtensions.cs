using Panacee.Sigma.Application.Common.Models;
using Microsoft.AspNetCore.Identity;

namespace Panacee.Sigma.Infrastructure.Identity;

public static class IdentityResultExtensions
{
    public static Panacee.Sigma.Application.Common.Models.Result ToApplicationResult(this IdentityResult result)
    {
        return result.Succeeded
            ? Panacee.Sigma.Application.Common.Models.Result.Success()
            : Panacee.Sigma.Application.Common.Models.Result.Failure(result.Errors.Select(e => e.Description));
    }
}
