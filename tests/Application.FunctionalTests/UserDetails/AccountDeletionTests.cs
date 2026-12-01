using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.UserDetails.Commands.CreateUserDetail;
using Panacee.Sigma.Application.UserDetails.Commands.DeleteMyAccount;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.FunctionalTests.UserDetails;

using static Testing;

public class AccountDeletionTests : BaseTestFixture
{
    [Test]
    public async Task DeleteMyAccount_ShouldThrow_WhenPasswordWrong()
    {
        await RunAsDefaultUserAsync();

        await SendAsync(new CreateUserDetailCommand
        {
            UserName = "tester",
            FullName = "Test User",
            Gender = Gender.Other,
            PlanType = PlanType.Free,
        });

        var act = async () => await SendAsync(new DeleteMyAccountCommand("wrong-password"));

        var ex = await act.ShouldThrowAsync<ApiException>();
        ex.StatusCode.ShouldBe(400);
        ex.ErrorCode.ShouldBe("INVALID_PASSWORD");
    }

    [Test]
    public async Task DeleteMyAccount_ShouldRemoveUserAndProfile_WhenPasswordCorrect()
    {
        var userId = await RunAsDefaultUserAsync();

        await SendAsync(new CreateUserDetailCommand
        {
            UserName = "tester",
            FullName = "Test User",
            Gender = Gender.Other,
            PlanType = PlanType.Free,
        });

        (await CountAsync<UserDetail>()).ShouldBe(1);

        await SendAsync(new DeleteMyAccountCommand("Testing1234!"));

        (await CountAsync<UserDetail>()).ShouldBe(0);

        (await FindApplicationUserByIdAsync(userId)).ShouldBeNull();
    }
}
