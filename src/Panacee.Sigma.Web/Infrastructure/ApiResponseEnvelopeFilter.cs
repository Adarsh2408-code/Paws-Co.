using Panacee.Sigma.Application.Common.Models;
using Microsoft.AspNetCore.Http;

namespace Panacee.Sigma.Web.Infrastructure;

/// <summary>
/// Wraps successful JSON payloads in <see cref="ApiResponse{T}"/> for consistent API contracts.
/// Skips <c>/api/Auth</c> so Identity bearer login/register/refresh responses stay unchanged for clients.
/// </summary>
public sealed class ApiResponseEnvelopeFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var path = context.HttpContext.Request.Path.Value ?? string.Empty;
        if (ShouldSkipEnvelope(path))
        {
            return await next(context);
        }

        var result = await next(context);
        return TransformResult(result);
    }

    private static bool ShouldSkipEnvelope(string path) =>
        path.StartsWith("/api/Auth", StringComparison.OrdinalIgnoreCase);

    private static object? TransformResult(object? result)
    {
        if (result is null)
        {
            return null;
        }

        if (result is not IResult)
        {
            return result;
        }

        if (result is IFileHttpResult)
        {
            return result;
        }

        var typeName = result.GetType().Name;
        if (typeName.Contains("Redirect", StringComparison.Ordinal))
        {
            return result;
        }

        var statusCode = result is IStatusCodeHttpResult sc ? sc.StatusCode : null;
        if (statusCode is int code && (code < StatusCodes.Status200OK || code >= StatusCodes.Status300MultipleChoices))
        {
            return result;
        }

        if (result is IValueHttpResult valueHttp)
        {
            var value = valueHttp.Value;
            if (value is null)
            {
                return result;
            }

            if (IsAlreadyApiResponse(value))
            {
                return result;
            }

            if (statusCode == StatusCodes.Status201Created)
            {
                var location = result.GetType().GetProperty("Location")?.GetValue(result)?.ToString() ?? "/";
                var wrapped = ApiResponse<object>.Success(value);
                return Results.Created(location, wrapped);
            }

            var okCode = statusCode ?? StatusCodes.Status200OK;
            var envelope = ApiResponse<object>.Success(value);
            return Results.Json(envelope, statusCode: okCode);
        }

        return result;
    }

    private static bool IsAlreadyApiResponse(object value)
    {
        var t = value.GetType();
        return t.IsGenericType && t.GetGenericTypeDefinition() == typeof(ApiResponse<>);
    }
}
