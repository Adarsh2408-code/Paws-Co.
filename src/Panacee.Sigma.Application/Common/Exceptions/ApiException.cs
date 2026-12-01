using System;

namespace Panacee.Sigma.Application.Common.Exceptions;

public class ApiException : Exception
{
    public string ErrorCode { get; }
    public int StatusCode { get; }

    public ApiException(string message, string errorCode = "API_ERROR", int statusCode = 400) : base(message)
    {
        ErrorCode = errorCode;
        StatusCode = statusCode;
    }
}
