using System.Text.Json.Serialization;

namespace Panacee.Sigma.Application.Common.Models;

/// <summary>Standard API envelope for success and failure (items 39–40).</summary>
public class ApiResponse<T>
{
    [JsonPropertyName("succeeded")]
    public bool Succeeded { get; set; }

    [JsonPropertyName("errorCode")]
    public string? ErrorCode { get; set; }

    [JsonPropertyName("message")]
    public string? Message { get; set; }

    [JsonPropertyName("data")]
    public T? Data { get; set; }

    /// <summary>Validation or field-level errors (RFC 7807–style keys).</summary>
    [JsonPropertyName("errors")]
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IDictionary<string, string[]>? Errors { get; set; }

    public static ApiResponse<T> Fail(
        string errorCode,
        string message,
        IDictionary<string, string[]>? errors = null)
    {
        return new ApiResponse<T>
        {
            Succeeded = false,
            ErrorCode = errorCode,
            Message = message,
            Errors = errors
        };
    }

    public static ApiResponse<T> Success(T data, string? message = null)
    {
        return new ApiResponse<T>
        {
            Succeeded = true,
            Data = data,
            Message = message
        };
    }
}
