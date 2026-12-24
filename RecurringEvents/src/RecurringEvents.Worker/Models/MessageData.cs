using System.Text.Json.Serialization;

namespace RecurringEvents.Worker.Models;

public class MessageData
{
    [JsonPropertyName("eventId")]
    public required string EventId { get; set; }

    [JsonPropertyName("eventType")]
    public required string EventType { get; set; }

    [JsonPropertyName("description")]
    public required string Description { get; set; }

    [JsonPropertyName("eventDate")]
    public required DateTimeOffset EventDate { get; set; }
}
