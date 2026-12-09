using RecurringEvents.Application.Interface.Repository;
using RecurringEvents.Application.Interface.Service;
using RecurringEvents.Domain.Entities;
using RecurringEvents.Domain.ValueObject;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RecurringEvents.Application.Service
{
    public class EventService : IRecurringEventService 
    {
        private readonly IRepository<Event> _repository;
        private readonly IRepository<RecurringEvent> _recurringEventRepository;
        private readonly IRepository<EventTypes> _eventTypesRepository;
        public EventService(IRepository<Event> dataProvider, IRepository<RecurringEvent> recurringEventRepository, IRepository<EventTypes> eventTypesRepository)
        {
            _repository= dataProvider;
            _recurringEventRepository = recurringEventRepository;
            _eventTypesRepository = eventTypesRepository;
        }

        public async Task<Event> CreateEvent(Event eventToCreate)
        {
            eventToCreate.Enable = true;
            return await _repository.Insert(eventToCreate);  
        }

        public async Task DeleteEvent(string objID, int eventTypeID)
        {
            var eventItem = await _repository.Where("EventID", objID);
            if (eventItem == null)
            {
                throw new Exception("Evento non trovato");
            }
            var item = eventItem.Where(x => x.EventType == eventTypeID).FirstOrDefault();
            if(item == null)
            {
                throw new Exception($"Tipo evento con ID ${eventTypeID} non trovato per l'evento ${objID}");
            }
            
            item.DateUpdate = DateTime.UtcNow;
            item.Enable = false;
            await _repository.Update(item);
        }

      
        public async Task<IEnumerable<RecurringEvent>> GetAll()
        {
           return await _recurringEventRepository.GetAll();
 
        }
 

        public  async Task<IEnumerable<EventTypes>> GetEventTypes()
        {
            IEnumerable<EventTypes> eventTypes = await _eventTypesRepository.GetAll();
            return eventTypes;
        }

        public async Task UpdateEvent(string objID, int eventTypeID, Event eventToUpdate)
        {
            var eventItem = await _repository.Where("EventID", objID);
            if (eventItem == null)
            {
                throw new Exception("Evento non trovato");
            }
            var item = eventItem.Where(x => x.EventType == eventTypeID).FirstOrDefault();
            if(item == null)
            {
                throw new Exception($"Tipo evento con ID ${eventTypeID} non trovato per l'evento ${objID}");
            }
             
             item.DateEvent = eventToUpdate.DateEvent;
             item.Description = eventToUpdate.Description;
             item.EventType = eventToUpdate.EventType;
             item.DateUpdate = DateTime.UtcNow;
             item.Enable = true;
            await _repository.Update(item);
        }

        async Task<IEnumerable<RecurringEvent>> IRecurringEventService.Where(string objID, int? eventTypeID)
        {
            
            var eventItems = await _recurringEventRepository.Where("EventID", objID);
            if(eventItems == null)
            {
                throw new Exception("Evento non trovato");
            }

            if (eventTypeID.HasValue)
            {
                return eventItems.Where(x => x.EventTypeID == eventTypeID.Value);
            }
            
            return eventItems;
        }
        /*
public async Task<IEnumerable<RecurringEvent>> GetEventsByDays(DateRange days)
{
IEnumerable<Event> events = await _repository.GetAll();           
var recurringEvents = from x in events
     where
        (new DateTime(1900, x.DateEvent.Month, x.DateEvent.Day)).CompareTo((new DateTime(1900, days.From.Month, days.From.Day))) >= 0
        &&
        (new DateTime(1900, x.DateEvent.Month, x.DateEvent.Day)).CompareTo((new DateTime(1900, days.To.Month, days.To.Day))) <= 0
     select new RecurringEvent(x.Id.ToString(), x.EventType, x.DateEvent, x.Description);

return recurringEvents;
}*/
    }
}
