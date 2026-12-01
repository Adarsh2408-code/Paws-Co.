//using Panacee.Sigma.Infrastructure.Identity;
//using Microsoft.AspNetCore.Http.HttpResults;
//using Microsoft.AspNetCore.Identity;
//using Microsoft.AspNetCore.Mvc;

//namespace Panacee.Sigma.Web.Endpoints;

//public partial class Auth : EndpointGroupBase
//{
//    public override void Map(RouteGroupBuilder groupBuilder)
//    {
//        groupBuilder.MapIdentityApi<ApplicationUser>();

//        groupBuilder.MapPost(Logout, "logout").RequireAuthorization();
//    }

//    [EndpointName(nameof(Logout))]
//    [EndpointSummary("Log out")]
//    [EndpointDescription("Logs out the current user by clearing the authentication cookie.")]
//    public async Task<Results<Ok, UnauthorizedHttpResult>> Logout(SignInManager<ApplicationUser> signInManager, [FromBody] object empty)
//    {
//        if (empty != null)
//        {
//            await signInManager.SignOutAsync();
//            return TypedResults.Ok();
//        }

//        return TypedResults.Unauthorized();
//    }
//}
