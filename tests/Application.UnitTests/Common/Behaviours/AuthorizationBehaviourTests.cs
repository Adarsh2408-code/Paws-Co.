using Moq;
using NUnit.Framework;
using Panacee.Sigma.Application.Common.Behaviours;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Interfaces;
using Panacee.Sigma.Application.Common.Security;
using Shouldly;

namespace Panacee.Sigma.Application.UnitTests.Common.Behaviours;

public class AuthorizationBehaviourTests
{
    private Mock<IUser> _user = null!;
    private Mock<IIdentityService> _identityService = null!;

    [SetUp]
    public void Setup()
    {
        _user = new Mock<IUser>();
        _identityService = new Mock<IIdentityService>();
    }

    [Test]
    public async Task ShouldThrowUnauthorizedWhenUserIdIsNull()
    {
        _user.SetupGet(u => u.Id).Returns((string?)null);
        var behaviour = new AuthorizationBehaviour<SingleRoleRequest, string>(_user.Object, _identityService.Object);

        await Should.ThrowAsync<UnauthorizedAccessException>(() =>
            behaviour.Handle(new SingleRoleRequest(), _ => Task.FromResult("ok"), CancellationToken.None));
    }

    [Test]
    public async Task ShouldAuthorizeWhenUserMatchesWhitespacePaddedRole()
    {
        _user.SetupGet(u => u.Id).Returns("user-1");
        _user.SetupGet(u => u.Roles).Returns(new List<string> { "Moderator" });
        var behaviour = new AuthorizationBehaviour<WhitespaceRoleRequest, string>(_user.Object, _identityService.Object);

        var result = await behaviour.Handle(new WhitespaceRoleRequest(), _ => Task.FromResult("ok"), CancellationToken.None);

        result.ShouldBe("ok");
    }

    [Test]
    public async Task ShouldThrowForbiddenWhenUserMissesOneOfMultipleRoleAttributes()
    {
        _user.SetupGet(u => u.Id).Returns("user-1");
        _user.SetupGet(u => u.Roles).Returns(new List<string> { "Admin" });
        var behaviour = new AuthorizationBehaviour<MultiAttributeRoleRequest, string>(_user.Object, _identityService.Object);

        await Should.ThrowAsync<ForbiddenAccessException>(() =>
            behaviour.Handle(new MultiAttributeRoleRequest(), _ => Task.FromResult("ok"), CancellationToken.None));
    }

    [Test]
    public async Task ShouldAuthorizeWhenUserSatisfiesAllRoleAttributes()
    {
        _user.SetupGet(u => u.Id).Returns("user-1");
        _user.SetupGet(u => u.Roles).Returns(new List<string> { "Admin", "Auditor" });
        var behaviour = new AuthorizationBehaviour<MultiAttributeRoleRequest, string>(_user.Object, _identityService.Object);

        var result = await behaviour.Handle(new MultiAttributeRoleRequest(), _ => Task.FromResult("ok"), CancellationToken.None);

        result.ShouldBe("ok");
    }

    [Authorize(Roles = "Admin")]
    private sealed record SingleRoleRequest;

    [Authorize(Roles = " Admin , Moderator ")]
    private sealed record WhitespaceRoleRequest;

    [Authorize(Roles = "Admin")]
    [Authorize(Roles = "Auditor")]
    private sealed record MultiAttributeRoleRequest;
}
