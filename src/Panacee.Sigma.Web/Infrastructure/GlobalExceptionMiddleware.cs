using System.Net;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Panacee.Sigma.Application.Common.Constants;
using Panacee.Sigma.Application.Common.Exceptions;
using Panacee.Sigma.Application.Common.Models;
using ValidationException = Panacee.Sigma.Application.Common.Exceptions.ValidationException;
using NotFoundException = Ardalis.GuardClauses.NotFoundException;

namespace Panacee.Sigma.Web.Infrastructure;

public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;
    private readonly IWebHostEnvironment _environment;

    public GlobalExceptionMiddleware(
        RequestDelegate next,
        ILogger<GlobalExceptionMiddleware> logger,
        IWebHostEnvironment environment)
    {
        _next = next;
        _logger = logger;
        _environment = environment;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (BadHttpRequestException ex)
        {
            _logger.LogWarning("Handled bad request: {Message}", ex.Message);
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsJsonAsync(
                ApiResponse<object>.Fail(ErrorCodes.BadRequest, ex.Message));
        }
        catch (ApiException ex)
        {
            _logger.LogWarning(ex, "API Exception: {Code}", ex.ErrorCode);
            await HandleApiExceptionAsync(context, ex);
        }
        catch (ValidationException ex)
        {
            _logger.LogWarning("Validation failed: {Errors}", string.Join("; ", ex.Errors.SelectMany(e => e.Value)));
            var message = ex.Errors.Values.SelectMany(v => v).FirstOrDefault() ?? ex.Message;
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsJsonAsync(
                ApiResponse<object>.Fail("VALIDATION_ERROR", message, ex.Errors));
        }
        catch (UnauthorizedAccessException)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsJsonAsync(ApiResponse<object>.Fail("UNAUTHORIZED", "Unauthorized"));
        }
        catch (ForbiddenAccessException)
        {
            _logger.LogWarning("Forbidden access");
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            await context.Response.WriteAsJsonAsync(ApiResponse<object>.Fail("FORBIDDEN", "Forbidden"));
        }
        catch (NotFoundException ex)
        {
            _logger.LogWarning("Not found: {Message}", ex.Message);
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            await context.Response.WriteAsJsonAsync(ApiResponse<object>.Fail("NOT_FOUND", ex.Message));
        }
        catch (DbUpdateException ex)
        {
            _logger.LogError(ex, "Database error");
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            await context.Response.WriteAsJsonAsync(
                ApiResponse<object>.Fail(ErrorCodes.InternalServerError, "A database error occurred while processing your request."));
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            if (TryUnwrapApiException(ex, out var apiEx))
            {
                await HandleApiExceptionAsync(context, apiEx);
                return;
            }

            if (TryUnwrapDbUpdateException(ex, out var dbEx))
            {
                _logger.LogError(dbEx, "Database error (wrapped)");
                context.Response.StatusCode = StatusCodes.Status500InternalServerError;
                await context.Response.WriteAsJsonAsync(
                    ApiResponse<object>.Fail(ErrorCodes.InternalServerError, "A database error occurred while processing your request."));
                return;
            }

            _logger.LogError(ex, "Unexpected error occurred");
            await HandleUnexpectedExceptionAsync(context, ex);
        }
    }

    private static bool TryUnwrapApiException(Exception ex, out ApiException apiException)
    {
        for (var e = ex; e != null; e = e.InnerException)
        {
            if (e is ApiException ae)
            {
                apiException = ae;
                return true;
            }
        }

        apiException = null!;
        return false;
    }

    private static bool TryUnwrapDbUpdateException(Exception ex, out DbUpdateException dbException)
    {
        for (var e = ex; e != null; e = e.InnerException)
        {
            if (e is DbUpdateException d)
            {
                dbException = d;
                return true;
            }
        }

        dbException = null!;
        return false;
    }

    private static async Task HandleApiExceptionAsync(HttpContext context, ApiException ex)
    {
        var response = ApiResponse<object>.Fail(ex.ErrorCode, ex.Message);
        context.Response.StatusCode = ex.StatusCode;
        await context.Response.WriteAsJsonAsync(response);
    }

    private async Task HandleUnexpectedExceptionAsync(HttpContext context, Exception ex)
    {
        var message = "An unexpected error occurred";
        if (_environment.IsDevelopment())
        {
            message = $"{ex.GetType().Name}: {ex.Message}";
        }

        var response = ApiResponse<object>.Fail(ErrorCodes.InternalServerError, message);
        context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
        await context.Response.WriteAsJsonAsync(response);
    }
}
