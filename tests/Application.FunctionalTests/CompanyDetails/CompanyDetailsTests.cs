using Panacee.Sigma.Application.CompanyDetails.Commands.CreateCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Commands.DeleteCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Commands.PatchCompanyDetail;
using Panacee.Sigma.Application.CompanyDetails.Queries.GetCurrentCompanyDetail;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Domain.Entities;
using Panacee.Sigma.Domain.Enums;

namespace Panacee.Sigma.Application.FunctionalTests.CompanyDetails;

using static Testing;

public class CompanyDetailsTests : BaseTestFixture
{
    [Test]
    public async Task CreateCompanyDetail_ShouldLinkRecordToCurrentUser()
    {
        var userId = await RunAsDefaultUserAsync();

        var id = await SendAsync(new CreateCompanyDetailCommand
        {
            UserName = "biz.owner",
            CompanyName = "Sigma Labs",
            ContactEmail = "biz@sigma.test",
            ContactPhone = "+91 9999999999",
            PlanType = PlanType.Enterprise,
            BusinessType = BusinessType.Other
        });

        var company = await FindAsync<CompanyDetail>(id);

        company.ShouldNotBeNull();
        company.UserId.ShouldBe(userId);
        company.CompanyName.ShouldBe("Sigma Labs");
    }

    [Test]
    public async Task CreateCompanyDetail_ShouldThrow_WhenBusinessAlreadyExistsForUser()
    {
        await RunAsDefaultUserAsync();

        await SendAsync(new CreateCompanyDetailCommand
        {
            UserName = "biz.owner",
            CompanyName = "Sigma Labs",
            PlanType = PlanType.Enterprise,
            BusinessType = BusinessType.Other
        });

        var action = async () => await SendAsync(new CreateCompanyDetailCommand
        {
            UserName = "biz.owner.2",
            CompanyName = "Sigma Labs 2",
            PlanType = PlanType.Enterprise,
            BusinessType = BusinessType.Other
        });

        var ex = await action.ShouldThrowAsync<ApiException>();
        ex.StatusCode.ShouldBe(409);
        (await CountAsync<CompanyDetail>()).ShouldBe(1);
    }

    [Test]
    public async Task PatchCompanyDetail_ShouldUpdateCurrentUsersBusinessOnly()
    {
        await RunAsDefaultUserAsync();

        await SendAsync(new CreateCompanyDetailCommand
        {
            UserName = "biz.owner",
            CompanyName = "Sigma Labs",
            ContactEmail = "old@sigma.test",
            PlanType = PlanType.Enterprise,
            BusinessType = BusinessType.Other
        });

        await SendAsync(new PatchCompanyDetailCommand
        {
            CompanyName = "Sigma Labs Updated",
            ContactEmail = "new@sigma.test"
        });

        var dto = await SendAsync(new GetCurrentCompanyDetailQuery());
        dto.ShouldNotBeNull();
        dto.CompanyName.ShouldBe("Sigma Labs Updated");
        dto.ContactEmail.ShouldBe("new@sigma.test");
    }

    [Test]
    public async Task DeleteCompanyDetail_ShouldDeleteCurrentUsersRecord()
    {
        await RunAsDefaultUserAsync();

        await SendAsync(new CreateCompanyDetailCommand
        {
            UserName = "biz.owner",
            CompanyName = "Sigma Labs",
            PlanType = PlanType.Enterprise,
            BusinessType = BusinessType.LLC
        });

        await SendAsync(new DeleteCompanyDetailCommand());

        var dto = await SendAsync(new GetCurrentCompanyDetailQuery());
        dto.ShouldBeNull();
    }
}
