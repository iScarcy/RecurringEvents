using System.Text.Json.Serialization;

namespace RecurringEvents.Worker.Models;

public class Message
{
   
    [JsonPropertyName("timestamp")]
    public required DateTimeOffset Timestamp { get; set; }

    [JsonPropertyName("data")]
    public required MessageData Data { get; set; }
}
