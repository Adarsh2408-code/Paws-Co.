-- Creates FollowRequests + registers migration in __EFMigrationsHistory (EF Core 10.0.3).
-- Run against the same database as appsettings "Panacee.SigmaDb" when "Invalid object name 'FollowRequests'" appears.

SET NOCOUNT ON;

IF OBJECT_ID(N'[dbo].[FollowRequests]', N'U') IS NULL
BEGIN
    CREATE TABLE [dbo].[FollowRequests] (
        [Id] int NOT NULL IDENTITY(1,1),
        [RequesterId] nvarchar(450) NOT NULL,
        [TargetUserId] nvarchar(450) NOT NULL,
        [CreatedUtc] datetime2 NOT NULL,
        CONSTRAINT [PK_FollowRequests] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_FollowRequest_NotSelf] CHECK ([RequesterId] <> [TargetUserId]),
        CONSTRAINT [FK_FollowRequests_AspNetUsers_RequesterId] FOREIGN KEY ([RequesterId]) REFERENCES [dbo].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_FollowRequests_AspNetUsers_TargetUserId] FOREIGN KEY ([TargetUserId]) REFERENCES [dbo].[AspNetUsers] ([Id]) ON DELETE NO ACTION
    );
    CREATE UNIQUE INDEX [IX_FollowRequests_RequesterId_TargetUserId] ON [dbo].[FollowRequests] ([RequesterId], [TargetUserId]);
    CREATE INDEX [IX_FollowRequests_TargetUserId] ON [dbo].[FollowRequests] ([TargetUserId]);
END

IF NOT EXISTS (SELECT 1 FROM [dbo].[__EFMigrationsHistory] WHERE [MigrationId] = N'20260424120000_AddFollowRequests')
BEGIN
    INSERT INTO [dbo].[__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20260424120000_AddFollowRequests', N'10.0.3');
END
