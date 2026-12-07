using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace TalentHub.Services
{
    public interface INotificationEmailSender
    {
        Task<bool> SendAsync(string toEmail, string subject, string body);
    }

    public class SmtpEmailSender : INotificationEmailSender
    {
        private readonly IConfiguration _config;
        private readonly ILogger<SmtpEmailSender> _logger;

        public SmtpEmailSender(IConfiguration config, ILogger<SmtpEmailSender> logger)
        {
            _config = config;
            _logger = logger;
        }

        public async Task<bool> SendAsync(string toEmail, string subject, string body)
        {
            try
            {
                var host = _config["Smtp:Host"] ?? throw new InvalidOperationException("Smtp:Host is missing.");
                var port = int.Parse(_config["Smtp:Port"] ?? "587");
                var username = _config["Smtp:Username"] ?? throw new InvalidOperationException("Smtp:Username is missing.");
                var password = _config["Smtp:Password"] ?? throw new InvalidOperationException("Smtp:Password is missing.");
                var fromEmail = _config["Smtp:FromEmail"] ?? throw new InvalidOperationException("Smtp:FromEmail is missing.");
                var fromName = _config["Smtp:FromName"] ?? "FlashTalent";

                var message = new MimeMessage();
                message.From.Add(new MailboxAddress(fromName, fromEmail));
                message.To.Add(MailboxAddress.Parse(toEmail));
                message.Subject = subject;
                message.Body = new TextPart("plain") { Text = body };

                // New client per send: SmtpClient isn't thread-safe and Hangfire runs jobs concurrently.
                using var client = new SmtpClient { Timeout = 15000 };
                await client.ConnectAsync(host, port, SecureSocketOptions.StartTls);
                await client.AuthenticateAsync(username, password);
                await client.SendAsync(message);
                await client.DisconnectAsync(true);

                return true;
            }
            catch (SmtpCommandException ex)
            {
                _logger.LogError(ex, "SMTP rejected email to {ToEmail}. Status: {StatusCode}.", toEmail, ex.StatusCode);
                return false;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Sending email to {ToEmail} failed with an exception.", toEmail);
                return false;
            }
        }
    }
}