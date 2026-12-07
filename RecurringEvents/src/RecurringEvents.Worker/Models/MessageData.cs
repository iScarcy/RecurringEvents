using System.Text.Json.Serialization;

namespace RecurringEvents.Worker.Models;

public class MessageData
{
    [JsonPropertyName("eventId")]
    public required Guid EventId { get; set; }

    [JsonPropertyName("personId")]
    public required Guid PersonId { get; set; }

    [JsonPropertyName("eventType")]
    public required string EventType { get; set; }

    [JsonPropertyName("description")]
    public required string Description { get; set; }

    [JsonPropertyName("eventDate")]
    public required DateTimeOffset EventDate { get; set; }
}
