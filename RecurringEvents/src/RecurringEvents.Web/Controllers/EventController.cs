using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using RecurringEvents.Application.Interface.Service;
using RecurringEvents.Domain.Entities;
using RecurringEvents.Domain.ValueObject;
using RecurringEvents.Web.Models;

namespace RecurringEvents.Web.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class EventController : ControllerBase
    {

        
        private readonly IRecurringEventService _eventService;
        private readonly ILogger<EventController> _logger;
    
        /// <summary>
        /// costruttore
        /// </summary>
     
        public EventController(
            IRecurringEventService eventService,
            ILogger<EventController> logger)
        {
            _eventService   = eventService;
            _logger = logger;
        }

    [HttpGet]
    public async Task<ActionResult> GetAll() 
    {
        try
        {
            
            var events = await _eventService.GetAll();
            _logger.LogDebug("Listed recurring events.");

            return Ok(events);

        }catch(Exception ex)
        {
            _logger.LogError(ex, "Failed to list recurring events.");
            return Problem(ex.Message);    
        }
    }
            
        [HttpGet("{objID}/{eventTypeID:int?}")]
        public async Task<ActionResult> GetEventByID(string objID, int? eventTypeID = null)
        {
            try
            {
                _logger.LogInformation(
                    "{Action} request parameters: {RequestParameters}",
                    nameof(GetEventByID),
                    JsonSerializer.Serialize(new { objID, eventTypeID }));
                var eventItem = await _eventService.Where(objID,eventTypeID);
                _logger.LogDebug("Retrieved events by identifier.");
                return Ok(eventItem);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to retrieve events by identifier.");
                return Problem(ex.Message);
            }
        }
        /// <summary>
        /// Restituisce tutti i tipi di eventi
        /// </summary>
        /// <returns></returns>
        [HttpGet("types")]
        public async Task<ActionResult> GetEventTypes()
        {
            try
            {
                var eventTypes = await _eventService.GetEventTypes();
                _logger.LogDebug("Listed event types.");
                return Ok(eventTypes);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to list event types.");
                return Problem(ex.Message);
            }
        }


        /// <summary>
        /// Crea un nuovo evento
        /// </summary>
        /// <param name="newEvent"></param>
        /// <returns></returns>
        [HttpPost]
        public async Task<ActionResult> CreateEvent(Event newEvent)
        {
            try
            {
                _logger.LogInformation(
                    "{Action} request body: {RequestBody}",
                    nameof(CreateEvent),
                    JsonSerializer.Serialize(newEvent));
                var createdEvent = await _eventService.CreateEvent(newEvent);
                _logger.LogInformation($"{nameof(CreateEvent)}: {createdEvent}");
                return Ok(createdEvent);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Failed to {nameof(CreateEvent)}.");
                return Problem(ex.Message);
            }
        }


        /// <summary>
        /// Aggiorna un evento tramite objID
        /// </summary>
        /// <param name="objID"></param>
        /// <param name="eventToUpdate"></param>
        /// <returns></returns>
        [HttpPatch]
        public async Task<ActionResult> UpdateEvent(string objID, int eventTypeID, Event eventToUpdate)
        {
            try
            {
                _logger.LogInformation(
                    "{Action} request parameters: {RequestParameters}",
                    nameof(UpdateEvent),
                    JsonSerializer.Serialize(new { objID, eventTypeID, eventToUpdate }));
                await _eventService.UpdateEvent(objID,eventTypeID, eventToUpdate);
                _logger.LogInformation("Updated event.");
                return Ok();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to update event.");
                return Problem(ex.Message);
            }
        }  

    /// <summary>
    /// Elimina un evento tramite objID
    /// </summary>
    /// <param name="objID"></param>
    /// <returns></returns>
        [HttpDelete]
        public async Task<ActionResult> DeleteEvent(string objID, int eventTypeID)
        {
            try
            {
                _logger.LogInformation(
                    "{Action} request parameters: {RequestParameters}",
                    nameof(DeleteEvent),
                    JsonSerializer.Serialize(new { objID, eventTypeID }));
                await _eventService.DeleteEvent(objID, eventTypeID);
                _logger.LogInformation("Deleted event.");
                return Ok();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to delete event.");
                return Problem(ex.Message);
            }
        }
    
    }
}
