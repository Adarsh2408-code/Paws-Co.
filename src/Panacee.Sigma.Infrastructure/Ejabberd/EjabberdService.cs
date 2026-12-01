using System.Data;
using System.Net.Http.Headers;
using System.Text;
using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;

namespace Panacee.Sigma.Infrastructure.Ejabberd;

public class EjabberdService : IEjabberdService
{
    private readonly HttpClient _http;
    private readonly IConfiguration _config;

    public EjabberdService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _config = config;
    }

    private void AddAuth(HttpRequestMessage request, string? user = null, string? pass = null)
    {
        var authUser = user ?? _config["Ejabberd:AdminUser"];
        // Ensure we only use the node part if it's a full JID for the auth header in some cases,
        // but for now let's keep it as provided and just ensure it's not null.
        if (string.IsNullOrEmpty(authUser)) authUser = "admin"; 

        var authPass = pass ?? _config["Ejabberd:AdminPassword"];
        var bytes = Encoding.UTF8.GetBytes($"{authUser}:{authPass}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Basic", Convert.ToBase64String(bytes));
    }

    private string GetHost() => _config["Ejabberd:Host"] ?? "localhost";

    public async Task<bool> RegisterUserAsync(string username, string password)
    {
        var host = GetHost();
        var payload = new
        {
            user = username,
            host = host,
            password = password
        };

        var responseString = await PostAsync("register", payload);
        if (string.IsNullOrWhiteSpace(responseString)) return false;

        var res = responseString.Trim().Trim('"').ToLower();
        
        // 1. Simple success cases
        if (res == "0" || res == "success" || res == "\"0\"") return true;

        // 2. Broad check for 'already registered' or similar conflict messages
        // We often treat these as success because the goal (user exists) is achieved.
        if (res.Contains("already registered") || 
            res.Contains("already exists") || 
            res.Contains("conflict") || 
            res.Contains("already_exists") || 
            res.Contains("exists") || 
            res.Contains("10090")) // 10090 is Ejabberd code for already registered
        {
            return true;
        }

        // 3. Optional: Detailed JSON parsing if needed for other status checks
        try
        {
            var result = JsonConvert.DeserializeObject<dynamic>(responseString);
            if (result != null)
            {
                string? status = result.status;
                if (status == "success") return true;
                
                string? message = result.message?.ToString().ToLower();
                if (message != null && (message.Contains("already registered") || message.Contains("exists")))
                {
                    return true;
                }
            }
        }
        catch
        {
            // Ignore parsing errors as we already did a broad check
        }

        return false;
    }

    public async Task<IReadOnlyList<string>> GetRegisteredUsersAsync()
    {
        var payload = new
        {
            host = GetHost()
        };

        var responseString = await PostAsync("registered_users", payload);
        return ParseRegisteredUsers(responseString);
    }

    public async Task<bool> ChangePasswordAsync(string username, string newPassword, string? adminUser = null, string? adminPass = null)
    {
        var host = GetHost();
        var payload = new
        {
            user = username,
            host = host,
            newpass = newPassword
        };

        var responseString = await PostAsync("change_password", payload, adminUser, adminPass);
        return responseString.Trim() == "0" || responseString.Trim() == "\"0\"";
    }

    public async Task<bool> SendMessageAsync(string fromUser, string toUser, string subjects, string message, string? adminUser = null, string? adminPass = null)
    {
        var host = GetHost();
        var from = fromUser.Contains("@") ? fromUser : $"{fromUser}@{host}";

        // `subjects` doubles as wire hint: "groupchat" → MUC (Ejabberd requires type "groupchat" + room JID).
        var isGroupChat = string.Equals(subjects, "groupchat", StringComparison.OrdinalIgnoreCase);
        string to;
        if (isGroupChat)
        {
            to = toUser.Contains("@conference.", StringComparison.OrdinalIgnoreCase)
                ? toUser
                : $"{toUser}@conference.{host}";
        }
        else
        {
            to = toUser.Contains("@") ? toUser : $"{toUser}@{host}";
        }

        var payload = new
        {
            type = isGroupChat ? "groupchat" : "chat",
            from = from,
            to = to,
            subject = isGroupChat ? string.Empty : subjects,
            body = message
        };

        var responseString = await PostAsync("send_message", payload, adminUser, adminPass);
        return responseString.Trim() == "0" || responseString.Trim() == "\"0\"" || responseString.ToLower().Contains("success");
    }

    public async Task<bool> CreateRoomAsync(string roomName, string mucService = "conference", string? adminUser = null, string? adminPass = null)
    {
        var host = GetHost();
        var payload = new
        {
            name = roomName,
            service = $"{mucService}.{host}",
            host = host
        };

        var responseString = await PostAsync("create_room", payload, adminUser, adminPass);
        return IsSuccessOrAlreadyExists(responseString);
    }

    public async Task<bool> DestroyRoomAsync(string roomName, string mucService = "conference", string? adminUser = null, string? adminPass = null)
    {
        var host = GetHost();
        var payload = new
        {
            name = roomName,
            service = $"{mucService}.{host}"
        };

        var responseString = await PostAsync("destroy_room", payload, adminUser, adminPass);
        return IsSuccessOrAlreadyExists(responseString);
    }

    public async Task<bool> SetRoomAffiliationAsync(string roomName, string userJid, string affiliation, string mucService = "conference", string? adminUser = null, string? adminPass = null)
    {
        var host = GetHost();
        var fullJid = userJid.Contains("@") ? userJid : $"{userJid}@{host}";

        var payload = new
        {
            name = roomName,
            service = $"{mucService}.{host}",
            jid = fullJid,
            affiliation = affiliation
        };

        var responseString = await PostAsync("set_room_affiliation", payload, adminUser, adminPass);
        return IsSuccessOrAlreadyExists(responseString);
    }

    public async Task<bool> AddRosterItemAsync(string localUser, string remoteUser, string nickname, string group = "Friends", string? adminUser = null, string? adminPass = null)
    {
        var host = GetHost();
        var pureLocalUser = (localUser ?? "").ToLower().Contains("@") ? localUser!.Split('@')[0].ToLower() : (localUser ?? "").ToLower();
        var pureLocalHost = (localUser ?? "").Contains("@") ? localUser!.Split('@')[1] : host;
        
        var pureRemoteUser = (remoteUser ?? "").ToLower().Contains("@") ? remoteUser!.Split('@')[0].ToLower() : (remoteUser ?? "").ToLower();
        var pureRemoteHost = (remoteUser ?? "").Contains("@") ? remoteUser!.Split('@')[1] : host;

        var payload = new
        {
            localuser = pureLocalUser,
            localserver = pureLocalHost,
            user = pureRemoteUser,
            server = pureRemoteHost,
            nick = nickname,
            group = group,
            subs = "both"
        };

        var responseString = await PostAsync("add_rosteritem", payload, adminUser, adminPass);
        var trimmed = (responseString ?? "").Trim().Trim('"');
        return trimmed == "0" || trimmed == "success";
    }

    public async Task<string> PostAsync(string endpoint, object data, string? user = null, string? pass = null)
    {
        var url = $"{_config["Ejabberd:BaseUrl"]}/{endpoint}";

        try
        {
            var request = new HttpRequestMessage(HttpMethod.Post, url);
            var json = JsonConvert.SerializeObject(data);
            request.Content = new StringContent(json, Encoding.UTF8, "application/json");

            AddAuth(request, user, pass);

            Console.WriteLine($">>> Ejabberd Request: {url}");
            Console.WriteLine($">>> Ejabberd Payload: {json}");

            await Task.Delay(2000);

            var response = await _http.SendAsync(request);
            var responseString = await response.Content.ReadAsStringAsync();

            Console.WriteLine($">>> Ejabberd Response ({response.StatusCode}): {responseString}");

            if (!response.IsSuccessStatusCode)
            {
                Console.WriteLine($">>> Ejabberd API Error: {response.StatusCode} - {responseString}");
            }

            return responseString;
        }
        catch (Exception ex)
        {
            Console.WriteLine($">>> Ejabberd FATAL Connection Error: {ex.Message}");
            if (ex.InnerException != null)
                Console.WriteLine($">>> Inner Exception: {ex.InnerException.Message}");
            
            throw;
        }
    }

    private static IReadOnlyList<string> ParseRegisteredUsers(string response)
    {
        if (string.IsNullOrWhiteSpace(response)) return Array.Empty<string>();

        var trimmed = response.Trim();

        // 1) Most common shape: JSON string array
        try
        {
            var direct = JsonConvert.DeserializeObject<List<string>>(trimmed);
            if (direct is { Count: > 0 }) return NormalizeUsers(direct);
        }
        catch
        {
            // fallback parsing below
        }

        // 2) Alternative shape: object containing an array/string field
        try
        {
            var token = JToken.Parse(trimmed);
            if (token is JArray arr)
            {
                return NormalizeUsers(arr.Values<string>());
            }

            if (token is JObject obj)
            {
                foreach (var key in new[] { "users", "registered_users", "result", "data" })
                {
                    var value = obj.GetValue(key, StringComparison.OrdinalIgnoreCase);
                    if (value is JArray usersArray) return NormalizeUsers(usersArray.Values<string>());
                    if (value?.Type == JTokenType.String) return SplitAndNormalize(value.Value<string>() ?? string.Empty);
                }
            }
        }
        catch
        {
            // fallback parsing below
        }

        // 3) Plain text fallback
        return SplitAndNormalize(trimmed.Trim('"'));
    }

    private static bool IsSuccessOrAlreadyExists(string responseString)
    {
        if (string.IsNullOrWhiteSpace(responseString))
        {
            return false;
        }

        var trimmed = responseString.Trim().Trim('"').ToLowerInvariant();
        return trimmed == "0"
            || trimmed == "success"
            || trimmed.Contains("already")
            || trimmed.Contains("exists")
            || trimmed.Contains("conflict");
    }

    private static IReadOnlyList<string> SplitAndNormalize(string raw)
    {
        var parts = raw.Split(new[] { '\r', '\n', ',', ';', ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
        return NormalizeUsers(parts);
    }

    private static IReadOnlyList<string> NormalizeUsers(IEnumerable<string?> users)
    {
        return users
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x!.Trim())
            .Select(x => x.Contains('@') ? x.Split('@')[0] : x)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(x => x, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}
