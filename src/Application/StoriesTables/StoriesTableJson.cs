using System.Text.Json;

namespace Panacee.Sigma.Application.StoriesTables;

public static class StoriesTableJson
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static List<string> ParseViewerIds(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return new List<string>();
        }

        try
        {
            return JsonSerializer.Deserialize<List<string>>(raw, JsonOptions) ?? new List<string>();
        }
        catch
        {
            return new List<string>();
        }
    }

    public static string SerializeViewerIds(List<string> viewerIds)
    {
        return JsonSerializer.Serialize(viewerIds.Distinct().ToList(), JsonOptions);
    }

    public static List<StoryReplyData> ParseReplies(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return new List<StoryReplyData>();
        }

        try
        {
            return JsonSerializer.Deserialize<List<StoryReplyData>>(raw, JsonOptions) ?? new List<StoryReplyData>();
        }
        catch
        {
            return new List<StoryReplyData>();
        }
    }

    public static string SerializeReplies(List<StoryReplyData> replies)
    {
        return JsonSerializer.Serialize(replies.OrderBy(r => r.CreatedAt).ToList(), JsonOptions);
    }
}

public sealed class StoryReplyData
{
    public string UserId { get; init; } = string.Empty;
    public string Message { get; init; } = string.Empty;
    public DateTimeOffset CreatedAt { get; init; }
}
