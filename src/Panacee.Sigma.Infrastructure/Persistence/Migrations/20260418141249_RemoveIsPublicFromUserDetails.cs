using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Panacee.Sigma.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class RemoveIsPublicFromUserDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsPublic",
                table: "UserDetails");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsPublic",
                table: "UserDetails",
                type: "bit",
                nullable: false,
                defaultValue: true);
        }
    }
}
