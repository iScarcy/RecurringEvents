using System.Text.Json.Serialization;

namespace RecurringEvents.Worker.Models;

public class Message
{
    [JsonPropertyName("messageId")]
    public required Guid MessageId { get; set; }

    [JsonPropertyName("timestamp")]
    public required DateTimeOffset Timestamp { get; set; }

    [JsonPropertyName("data")]
    public required MessageData Data { get; set; }
}
