namespace Panacee.Sigma.Application.Common.Interfaces;

public interface IEjabberdService
{
    Task<bool> RegisterUserAsync(string username, string password);
    Task<IReadOnlyList<string>> GetRegisteredUsersAsync();
    Task<bool> ChangePasswordAsync(string username, string newPassword, string? adminUser = null, string? adminPass = null);
    Task<bool> SendMessageAsync(string fromUser, string toUser, string subjects, string message, string? adminUser = null, string? adminPass = null);
    Task<bool> CreateRoomAsync(string roomName, string mucService = "conference", string? adminUser = null, string? adminPass = null);
    Task<bool> DestroyRoomAsync(string roomName, string mucService = "conference", string? adminUser = null, string? adminPass = null);
    Task<bool> SetRoomAffiliationAsync(string roomName, string userJid, string affiliation, string mucService = "conference", string? adminUser = null, string? adminPass = null);
    Task<bool> AddRosterItemAsync(string localUser, string remoteUser, string nickname, string group = "Friends", string? adminUser = null, string? adminPass = null);
    Task<string> PostAsync(string endpoint, object data, string? user = null, string? pass = null);
}
