using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Panacee.Sigma.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SocialConnectionsProfileSocial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsVerified",
                table: "UserDetails",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "ConnectionRequests",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RequesterId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    TargetUserId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    Status = table.Column<int>(type: "int", nullable: false),
                    CreatedUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RespondedUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ConnectionRequests", x => x.Id);
                    table.CheckConstraint("CK_ConnectionRequest_NotSelf", "[RequesterId] <> [TargetUserId]");
                    table.ForeignKey(
                        name: "FK_ConnectionRequests_AspNetUsers_RequesterId",
                        column: x => x.RequesterId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ConnectionRequests_AspNetUsers_TargetUserId",
                        column: x => x.TargetUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ProfileViews",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ViewerId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ProfileUserId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    ViewedUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProfileViews", x => x.Id);
                    table.CheckConstraint("CK_ProfileView_NotSelf", "[ViewerId] <> [ProfileUserId]");
                    table.ForeignKey(
                        name: "FK_ProfileViews_AspNetUsers_ProfileUserId",
                        column: x => x.ProfileUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ProfileViews_AspNetUsers_ViewerId",
                        column: x => x.ViewerId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "UserBlocks",
                columns: table => new
                {
                    BlockerId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    BlockedUserId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    CreatedUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserBlocks", x => new { x.BlockerId, x.BlockedUserId });
                    table.CheckConstraint("CK_UserBlock_NotSelf", "[BlockerId] <> [BlockedUserId]");
                    table.ForeignKey(
                        name: "FK_UserBlocks_AspNetUsers_BlockedUserId",
                        column: x => x.BlockedUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UserBlocks_AspNetUsers_BlockerId",
                        column: x => x.BlockerId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "UserMutes",
                columns: table => new
                {
                    MuterId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    MutedUserId = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    CreatedUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserMutes", x => new { x.MuterId, x.MutedUserId });
                    table.CheckConstraint("CK_UserMute_NotSelf", "[MuterId] <> [MutedUserId]");
                    table.ForeignKey(
                        name: "FK_UserMutes_AspNetUsers_MutedUserId",
                        column: x => x.MutedUserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UserMutes_AspNetUsers_MuterId",
                        column: x => x.MuterId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ConnectionRequests_RequesterId_TargetUserId",
                table: "ConnectionRequests",
                columns: new[] { "RequesterId", "TargetUserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ConnectionRequests_Status_TargetUserId",
                table: "ConnectionRequests",
                columns: new[] { "Status", "TargetUserId" });

            migrationBuilder.CreateIndex(
                name: "IX_ConnectionRequests_TargetUserId",
                table: "ConnectionRequests",
                column: "TargetUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ProfileViews_ProfileUserId_ViewedUtc",
                table: "ProfileViews",
                columns: new[] { "ProfileUserId", "ViewedUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_ProfileViews_ViewerId",
                table: "ProfileViews",
                column: "ViewerId");

            migrationBuilder.CreateIndex(
                name: "IX_UserBlocks_BlockedUserId",
                table: "UserBlocks",
                column: "BlockedUserId");

            migrationBuilder.CreateIndex(
                name: "IX_UserMutes_MutedUserId",
                table: "UserMutes",
                column: "MutedUserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ConnectionRequests");

            migrationBuilder.DropTable(
                name: "ProfileViews");

            migrationBuilder.DropTable(
                name: "UserBlocks");

            migrationBuilder.DropTable(
                name: "UserMutes");

            migrationBuilder.DropColumn(
                name: "IsVerified",
                table: "UserDetails");
        }
    }
}
