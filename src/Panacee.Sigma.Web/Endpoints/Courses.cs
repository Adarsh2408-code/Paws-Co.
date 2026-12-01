using MediatR;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using ForbidHttpResult = Microsoft.AspNetCore.Http.HttpResults.ForbidHttpResult;
using Panacee.Sigma.Application.Courses;
using Panacee.Sigma.Application.Courses.Commands.CreateCourse;
using Panacee.Sigma.Application.Courses.Commands.CreateLesson;
using Panacee.Sigma.Application.Courses.Commands.DeleteCourse;
using Panacee.Sigma.Application.Courses.Commands.DeleteLesson;
using Panacee.Sigma.Application.Courses.Commands.EnrollInCourse;
using Panacee.Sigma.Application.Courses.Commands.MarkLessonComplete;
using Panacee.Sigma.Application.Courses.Commands.PublishCourse;
using Panacee.Sigma.Application.Courses.Commands.RecordCourseView;
using Panacee.Sigma.Application.Courses.Commands.ReorderLessons;
using Panacee.Sigma.Application.Courses.Commands.SetCourseDraft;
using Panacee.Sigma.Application.Courses.Commands.UpdateCourse;
using Panacee.Sigma.Application.Courses.Commands.UpdateLesson;
using Panacee.Sigma.Application.Courses.Commands.UpdateLessonProgress;
using Panacee.Sigma.Application.Courses.Queries.GetCourseAnalytics;
using Panacee.Sigma.Application.Courses.Queries.GetCourseById;
using Panacee.Sigma.Application.Courses.Queries.GetCourses;
using Panacee.Sigma.Application.Courses.Queries.GetMyCourses;
using Panacee.Sigma.Application.Courses.Queries.GetMyEnrolledCourses;

namespace Panacee.Sigma.Web.Endpoints;

public class Courses : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(GetCoursesList, "").RequireAuthorization();
        groupBuilder.MapGet(GetMyCoursesList, "mine").RequireAuthorization();
        groupBuilder.MapGet(GetMyEnrolledCoursesList, "enrolled").RequireAuthorization();
        groupBuilder.MapGet(GetCourse, "{id:int}").RequireAuthorization();
        groupBuilder.MapGet(GetAnalytics, "{id:int}/analytics").RequireAuthorization();

        groupBuilder.MapPost(CreateCourse, "").RequireAuthorization();
        groupBuilder.MapPatch(UpdateCourse, "{id:int}").RequireAuthorization();
        groupBuilder.MapDelete(DeleteCourse, "{id:int}").RequireAuthorization();
        groupBuilder.MapPost(PublishCourse, "{id:int}/publish").RequireAuthorization();
        groupBuilder.MapPost(SetDraft, "{id:int}/draft").RequireAuthorization();
        groupBuilder.MapPost(RecordView, "{id:int}/view").RequireAuthorization();

        groupBuilder.MapPost(CreateLesson, "{id:int}/lessons").RequireAuthorization();
        groupBuilder.MapPatch(UpdateLesson, "lessons/{lessonId:int}").RequireAuthorization();
        groupBuilder.MapDelete(DeleteLesson, "lessons/{lessonId:int}").RequireAuthorization();
        groupBuilder.MapPut(ReorderLessons, "{id:int}/lessons/reorder").RequireAuthorization();

        groupBuilder.MapPost(Enroll, "{id:int}/enroll").RequireAuthorization();
        groupBuilder.MapPost(MarkComplete, "{id:int}/lessons/{lessonId:int}/complete").RequireAuthorization();
        groupBuilder.MapPatch(UpdateProgress, "{id:int}/lessons/{lessonId:int}/progress").RequireAuthorization();
    }

    public async Task<Ok<List<CourseListItemDto>>> GetCoursesList(
        ISender sender,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 20,
        [FromQuery] string? creatorUserId = null)
    {
        var list = await sender.Send(new GetCoursesQuery
        {
            Skip = skip,
            Take = take,
            CreatorUserId = creatorUserId,
        });
        return TypedResults.Ok(list);
    }

    public async Task<Ok<List<CourseListItemDto>>> GetMyCoursesList(
        ISender sender,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50)
    {
        var list = await sender.Send(new GetMyCoursesQuery { Skip = skip, Take = take });
        return TypedResults.Ok(list);
    }

    public async Task<Ok<List<EnrolledCourseListItemDto>>> GetMyEnrolledCoursesList(
        ISender sender,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 30)
    {
        var list = await sender.Send(new GetMyEnrolledCoursesQuery { Skip = skip, Take = take });
        return TypedResults.Ok(list);
    }

    public async Task<Results<Ok<CourseDetailDto>, NotFound>> GetCourse(ISender sender, [FromRoute] int id)
    {
        try
        {
            var dto = await sender.Send(new GetCourseByIdQuery(id));
            return TypedResults.Ok(dto);
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
    }

    public async Task<Results<Ok<CourseAnalyticsDto>, NotFound, ForbidHttpResult>> GetAnalytics(ISender sender, [FromRoute] int id)
    {
        try
        {
            var dto = await sender.Send(new GetCourseAnalyticsQuery(id));
            return TypedResults.Ok(dto);
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Created<int>> CreateCourse(ISender sender, [FromBody] CreateCourseCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/api/Courses/{id}", id);
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> UpdateCourse(
        ISender sender,
        [FromRoute] int id,
        [FromBody] UpdateCourseCommand body)
    {
        try
        {
            await sender.Send(body with { CourseId = id });
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> DeleteCourse(ISender sender, [FromRoute] int id)
    {
        try
        {
            await sender.Send(new DeleteCourseCommand(id));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> PublishCourse(ISender sender, [FromRoute] int id)
    {
        try
        {
            await sender.Send(new PublishCourseCommand(id));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> SetDraft(ISender sender, [FromRoute] int id)
    {
        try
        {
            await sender.Send(new SetCourseDraftCommand(id));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound>> RecordView(ISender sender, [FromRoute] int id)
    {
        try
        {
            await sender.Send(new RecordCourseViewCommand(id));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
    }

    public async Task<Results<Created<int>, NotFound, ForbidHttpResult>> CreateLesson(
        ISender sender,
        [FromRoute] int id,
        [FromBody] CreateLessonCommand body)
    {
        try
        {
            var lessonId = await sender.Send(body with { CourseId = id });
            return TypedResults.Created($"/api/Courses/lessons/{lessonId}", lessonId);
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> UpdateLesson(
        ISender sender,
        [FromRoute] int lessonId,
        [FromBody] UpdateLessonCommand body)
    {
        try
        {
            await sender.Send(body with { LessonId = lessonId });
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> DeleteLesson(ISender sender, [FromRoute] int lessonId)
    {
        try
        {
            await sender.Send(new DeleteLessonCommand(lessonId));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> ReorderLessons(
        ISender sender,
        [FromRoute] int id,
        [FromBody] ReorderLessonsCommand body)
    {
        try
        {
            await sender.Send(body with { CourseId = id });
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound>> Enroll(ISender sender, [FromRoute] int id)
    {
        try
        {
            await sender.Send(new EnrollInCourseCommand(id));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> MarkComplete(
        ISender sender,
        [FromRoute] int id,
        [FromRoute] int lessonId)
    {
        try
        {
            await sender.Send(new MarkLessonCompleteCommand(id, lessonId));
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }

    public async Task<Results<NoContent, NotFound, ForbidHttpResult>> UpdateProgress(
        ISender sender,
        [FromRoute] int id,
        [FromRoute] int lessonId,
        [FromBody] UpdateLessonProgressBody body)
    {
        try
        {
            await sender.Send(new UpdateLessonProgressCommand
            {
                CourseId = id,
                LessonId = lessonId,
                LastPositionSeconds = body.LastPositionSeconds,
            });
            return TypedResults.NoContent();
        }
        catch (Ardalis.GuardClauses.NotFoundException)
        {
            return TypedResults.NotFound();
        }
        catch (Panacee.Sigma.Application.Common.Exceptions.ForbiddenAccessException)
        {
            return TypedResults.Forbid();
        }
    }
}

public record UpdateLessonProgressBody
{
    public int LastPositionSeconds { get; init; }
}
