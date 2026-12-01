namespace RecurringEvents.Application.Interface.Service;

using RecurringEvents.Domain.Entities;
using RecurringEvents.Domain.ValueObject;
//eventi ricorrenti generici
public interface IRecurringEventService
{
    Task<IEnumerable<RecurringEvent>> GetAll();
    Task<IEnumerable<EventTypes>> GetEventTypes();
    Task<IEnumerable<RecurringEvent>> Where(string objID, int? eventTypeID);
    Task UpdateEvent(string objID, int eventTypeID, Event eventToUpdate);
    Task DeleteEvent(string objID,int eventTypeID);

    Task<Event> CreateEvent(Event eventToCreate);
}
