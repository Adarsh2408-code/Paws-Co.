using Panacee.Sigma.Application.Common.Models;
using Microsoft.AspNetCore.Diagnostics;
using Panacee.Sigma.Application.Common.Exceptions;
using AppValidationException = Panacee.Sigma.Application.Common.Exceptions.ValidationException;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Web.Infrastructure;

/// <summary>
/// Aligns with <see cref="ApiResponse{T}"/> when this handler is used (e.g. with <c>UseExceptionHandler</c>).
/// Primary API errors still flow through <see cref="GlobalExceptionMiddleware"/>.
/// </summary>
public class CustomExceptionHandler : IExceptionHandler
{
    private readonly Dictionary<Type, Func<HttpContext, Exception, Task>> _exceptionHandlers;

    public CustomExceptionHandler()
    {
        _exceptionHandlers = new()
        {
            { typeof(AppValidationException), HandleValidationException },
            { typeof(NotFoundException), HandleNotFoundException },
            { typeof(UnauthorizedAccessException), HandleUnauthorizedAccessException },
            { typeof(ForbiddenAccessException), HandleForbiddenAccessException },
        };
    }

    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var exceptionType = exception.GetType();

        if (_exceptionHandlers.TryGetValue(exceptionType, out var handler))
        {
            await handler.Invoke(httpContext, exception);
            return true;
        }

        return false;
    }

    private static async Task HandleValidationException(HttpContext httpContext, Exception ex)
    {
        var exception = (AppValidationException)ex;

        httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;

        var message = exception.Errors.Values.SelectMany(v => v).FirstOrDefault() ?? exception.Message;
        await httpContext.Response.WriteAsJsonAsync(
            ApiResponse<object>.Fail("VALIDATION_ERROR", message, exception.Errors));
    }

    private static async Task HandleNotFoundException(HttpContext httpContext, Exception ex)
    {
        var exception = (NotFoundException)ex;

        httpContext.Response.StatusCode = StatusCodes.Status404NotFound;

        await httpContext.Response.WriteAsJsonAsync(
            ApiResponse<object>.Fail("NOT_FOUND", exception.Message));
    }

    private static async Task HandleUnauthorizedAccessException(HttpContext httpContext, Exception ex)
    {
        httpContext.Response.StatusCode = StatusCodes.Status401Unauthorized;

        await httpContext.Response.WriteAsJsonAsync(
            ApiResponse<object>.Fail("UNAUTHORIZED", "Unauthorized"));
    }

    private static async Task HandleForbiddenAccessException(HttpContext httpContext, Exception ex)
    {
        httpContext.Response.StatusCode = StatusCodes.Status403Forbidden;

        await httpContext.Response.WriteAsJsonAsync(
            ApiResponse<object>.Fail("FORBIDDEN", "Forbidden"));
    }
}
