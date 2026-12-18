using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Sever.Migrations
{
    /// <inheritdoc />
    public partial class UpdateQuizGroupMember : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_QuizGroupMembers_QuizGroups_QuizGroupId",
                table: "QuizGroupMembers");

            migrationBuilder.DropPrimaryKey(
                name: "PK_QuizGroupMembers",
                table: "QuizGroupMembers");

            migrationBuilder.AlterColumn<int>(
                name: "QuizGroupId",
                table: "QuizGroupMembers",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<int>(
                name: "QuizId",
                table: "QuizGroupMembers",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddPrimaryKey(
                name: "PK_QuizGroupMembers",
                table: "QuizGroupMembers",
                columns: new[] { "QuizId", "UserId" });

            migrationBuilder.CreateIndex(
                name: "IX_QuizGroupMembers_QuizGroupId",
                table: "QuizGroupMembers",
                column: "QuizGroupId");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizGroupMembers_QuizGroups_QuizGroupId",
                table: "QuizGroupMembers",
                column: "QuizGroupId",
                principalTable: "QuizGroups",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_QuizGroupMembers_Quizzes_QuizId",
                table: "QuizGroupMembers",
                column: "QuizId",
                principalTable: "Quizzes",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_QuizGroupMembers_QuizGroups_QuizGroupId",
                table: "QuizGroupMembers");

            migrationBuilder.DropForeignKey(
                name: "FK_QuizGroupMembers_Quizzes_QuizId",
                table: "QuizGroupMembers");

            migrationBuilder.DropPrimaryKey(
                name: "PK_QuizGroupMembers",
                table: "QuizGroupMembers");

            migrationBuilder.DropIndex(
                name: "IX_QuizGroupMembers_QuizGroupId",
                table: "QuizGroupMembers");

            migrationBuilder.DropColumn(
                name: "QuizId",
                table: "QuizGroupMembers");

            migrationBuilder.AlterColumn<int>(
                name: "QuizGroupId",
                table: "QuizGroupMembers",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AddPrimaryKey(
                name: "PK_QuizGroupMembers",
                table: "QuizGroupMembers",
                columns: new[] { "QuizGroupId", "UserId" });

            migrationBuilder.AddForeignKey(
                name: "FK_QuizGroupMembers_QuizGroups_QuizGroupId",
                table: "QuizGroupMembers",
                column: "QuizGroupId",
                principalTable: "QuizGroups",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
