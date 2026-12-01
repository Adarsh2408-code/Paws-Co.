using System;
using System.Collections.Generic;
using System.Text;
using Panacee.Sigma.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace Panacee.Sigma.Infrastructure.Services.Email;
public class EmailService : IEmailSender
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task SendEmailAsync(string email, string subject, string message)
    {
        var enableNotifications = _config.GetValue<bool>("EmailSettings:EnableEmailNotifications");
        if (!enableNotifications)
        {
            _logger.LogInformation("Email notifications are disabled. Skipping email to {Email}", email);
            return;
        }

        try
        {
            var smtpSettings = _config.GetSection("EmailSettings:SmtpSettings");
            var fromEmail = _config["EmailSettings:DefaultFromEmail"] ?? "panaceemarketing@gmail.com";

            var server = smtpSettings["Server"];
            var port = int.Parse(smtpSettings["Port"] ?? "25");
            var username = smtpSettings["Username"];
            var password = smtpSettings["Password"];
            var enableSsl = bool.Parse(smtpSettings["EnableSsl"] ?? "false");

            _logger.LogInformation("Attempting to send email to {Email} via {Server}:{Port} (SSL: {EnableSsl})", email, server, port, enableSsl);

            using var client = new System.Net.Mail.SmtpClient(server)
            {
                Port = port,
                UseDefaultCredentials = false,
                Credentials = new System.Net.NetworkCredential(username, password),
                EnableSsl = enableSsl,
            };

            var mailMessage = new System.Net.Mail.MailMessage(fromEmail, email, subject, message)
            {
                IsBodyHtml = true
            };

            await client.SendMailAsync(mailMessage);
            _logger.LogInformation("Email sent successfully to {Email}", email);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send email to {Email}. Please check SMTP settings and network connectivity.", email);
            throw;
        }
    }
}
