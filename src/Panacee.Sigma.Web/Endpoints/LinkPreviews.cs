using System.Net;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;

namespace Panacee.Sigma.Web.Endpoints;

public class LinkPreviews : EndpointGroupBase
{
    public override void Map(RouteGroupBuilder groupBuilder)
    {
        groupBuilder.MapGet(Preview, "preview").RequireAuthorization();
    }

    [EndpointName(nameof(Preview))]
    [EndpointSummary("Lightweight OG-style preview for a public https URL")]
    public async Task<Ok<LinkPreviewResponse>> Preview(
        IHttpClientFactory httpClientFactory,
        [FromQuery] string url,
        CancellationToken cancellationToken)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            return TypedResults.Ok(new LinkPreviewResponse(url ?? "", "", null, null, null));
        }

        var host = uri.Host;
        string? title = null;
        string? description = null;
        string? imageUrl = null;

        try
        {
            var client = httpClientFactory.CreateClient("linkPreview");
            using var response = await client.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            if (response.StatusCode == HttpStatusCode.OK && response.Content.Headers.ContentType?.MediaType?.Contains("html") == true)
            {
                var html = await response.Content.ReadAsStringAsync(cancellationToken);
                title = MatchMeta(html, @"<meta[^>]+property=[""']og:title[""'][^>]+content=[""']([^""']+)[""']", @"<title[^>]*>([^<]+)</title>");
                description = MatchMeta(html, @"<meta[^>]+property=[""']og:description[""'][^>]+content=[""']([^""']+)[""']", null);
                imageUrl = MatchMeta(html, @"<meta[^>]+property=[""']og:image[""'][^>]+content=[""']([^""']+)[""']", null);
            }
        }
        catch
        {
            // fall through with host-only response
        }

        return TypedResults.Ok(new LinkPreviewResponse(url, host, title, description, imageUrl));
    }

    private static string? MatchMeta(string html, string primary, string? fallbackPattern)
    {
        var m = Regex.Match(html, primary, RegexOptions.IgnoreCase | RegexOptions.Singleline);
        if (m.Success && m.Groups.Count > 1)
        {
            return WebUtility.HtmlDecode(m.Groups[1].Value.Trim());
        }

        if (fallbackPattern != null)
        {
            m = Regex.Match(html, fallbackPattern, RegexOptions.IgnoreCase | RegexOptions.Singleline);
            if (m.Success && m.Groups.Count > 1)
            {
                return WebUtility.HtmlDecode(m.Groups[1].Value.Trim());
            }
        }

        return null;
    }
}

public record LinkPreviewResponse(string Url, string Host, string? Title, string? Description, string? ImageUrl);
