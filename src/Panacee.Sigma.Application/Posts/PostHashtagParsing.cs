using System.Text.RegularExpressions;

namespace Panacee.Sigma.Application.Posts;

/// <summary>
/// Extracts #tag tokens from caption/hashtags for <see cref="Hashtags.Commands.SyncPostHashtags.SyncPostHashtagsCommand"/>.
/// </summary>
public static class PostHashtagParsing
{
    private static readonly Regex HashRegex = new(@"#([A-Za-z0-9_]+)", RegexOptions.Compiled);

    public static List<string> ExtractTags(string? hashtagsField, string? content)
    {
        var set = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        Scan(hashtagsField, set);
        Scan(content, set);
        return set.ToList();
    }

    private static void Scan(string? text, HashSet<string> set)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            return;
        }

        foreach (Match m in HashRegex.Matches(text))
        {
            var tag = m.Groups[1].Value;
            if (tag.Length > 0)
            {
                set.Add(tag);
            }
        }
    }
}
