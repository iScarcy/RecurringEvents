using MediatR;
using RecurringEvents.Application.DomainEvents;
using RecurringEvents.Worker.Models;

namespace RecurringEvents.Worker.Service;

public class EventService
{
    private readonly IMediator _mediator;

    public EventService(IMediator mediator)
    {
        _mediator = mediator;
    }

    public async Task ProcessEventAsync(
        Message message,
        string routingKey,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(message);
        ArgumentNullException.ThrowIfNull(message.Data);
        ArgumentException.ThrowIfNullOrWhiteSpace(message.Data.EventType);

        var eventId = message.Data.EventId.ToString();
        var eventDate = message.Data.EventDate.UtcDateTime;

        switch (routingKey)
        {
            case "addressbook.event.created":
                await _mediator.Send(
                    new EventWasCreated(
                        eventId,
                        message.Data.EventType,
                        eventDate,
                        message.Data.Description),
                    cancellationToken);
                break;

            case "addressbook.event.updated":
                await _mediator.Send(
                    new EventWasUpdated(
                        eventId,
                        message.Data.EventType,
                        eventDate,
                        message.Data.Description),
                    cancellationToken);
                break;

            default:
                throw new ArgumentOutOfRangeException(
                    nameof(routingKey),
                    routingKey,
                    "Unsupported event routing key.");
        }
    }
}
