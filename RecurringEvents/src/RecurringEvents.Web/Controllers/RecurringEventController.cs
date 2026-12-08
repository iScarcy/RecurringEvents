using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

using MediatR;
using models = RecurringEvents.Web.Models;
using RecurringEvents.Application.DomainEvents;
using RecurringEvents.Domain.Entities;
using RecurringEvents.Domain.ValueObject;
using Microsoft.AspNetCore.Authorization;
using RecurringEvents.Web.Models;
using RecurringEvents.Application.Interface.Service;

namespace RecurringEvents.Web.Controllers;

/// <summary>
/// RecurringEventController
/// Controller che contiene i metodi degli eventi ricorrenti
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class RecurringEventController : ControllerBase
{
    private readonly IMediator _mediator; 
    private readonly ILogger<RecurringEventController> _logger;
    /// <summary>
    /// costruttori
    /// </summary>
    /// <param name="mediator"></param>
    public RecurringEventController(
        IMediator mediator,
        ILogger<RecurringEventController> logger)
    {
        _mediator = mediator;
        _logger = logger;
        
    }

    /// <summary>
    /// Evento invocato quando il sistema si avvia per estrarre gli eventi da giorno in poi
    /// </summary>
    /// <returns></returns>
   [HttpGet("SystemWasStared")]
   public async Task<IEnumerable<Event>> SystemWasStarted()
    {
        try
        {
            SystemWasStarted dataEvent = new SystemWasStarted();
            var events = await _mediator.Send(dataEvent);
            _logger.LogInformation("Loaded events after system startup.");
            return events;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to load events after system startup.");
            throw;
        }
    }
  
    /// <summary>
    /// Evento invocato quando è stato creato un evento
    /// </summary>
    /// <param name="request"></param>
    /// <returns></returns>
    [HttpPost("EventWasCreated")]
    public async Task EventWasCreated(EventRequest request)
    {        
        try
        {
            _logger.LogInformation(
                "{Action} request body: {RequestBody}",
                nameof(EventWasCreated),
                JsonSerializer.Serialize(request));
            EventWasCreated eventWasCreated = new EventWasCreated(
                request.EventID,
                request.EventTypeDescription,
                request.DateEvent,
                request.Description);
            await _mediator.Send(eventWasCreated);
            _logger.LogInformation("Processed event-created request.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process event-created request.");
            throw;
        }
    }

    /// <summary>
    /// Evento invocato quando un evento è aggiornato
    /// </summary>
    /// <param name="request"></param>
    /// <returns></returns>
    [HttpPatch("EventWasUpdated")]
    public async Task EventWasUpdated(EventRequest request)
    {        
        try
        {
            _logger.LogInformation(
                "{Action} request body: {RequestBody}",
                nameof(EventWasUpdated),
                JsonSerializer.Serialize(request));
            EventWasUpdated eventWasUpdated = new EventWasUpdated(
                request.EventID,
                request.EventTypeDescription,
                request.DateEvent,
                request.Description);
            await _mediator.Send(eventWasUpdated);
            _logger.LogInformation("Processed event-updated request.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to process event-updated request.");
            throw;
        }
    }
}
