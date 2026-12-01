//SystemWasStarted

using MediatR;
using Microsoft.EntityFrameworkCore;
using RecurringEvents.Application.DomainEvents;
using RecurringEvents.Application.Interface.Repository;
using RecurringEvents.Domain.Entities;

namespace RecurringEvents.Infrastructure.DomainEvents;

public class SystemWasStartedHandler : IRequestHandler<SystemWasStarted, IEnumerable<Event>>
{
    private readonly ApplicationDbContext _dbContext;

    public SystemWasStartedHandler(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }
    
    // async Task IRequestHandler<EventWasCreated>.Handle(EventWasCreated request, CancellationToken cancellationToken)
    async Task<IEnumerable<Event>> IRequestHandler<SystemWasStarted, IEnumerable<Event>>.Handle(SystemWasStarted request, CancellationToken cancellationToken)
    {
         if(request == null ) 
                 throw new Exception("EventWasCreated request is null");
            
        DateTime startOfDay = request.DateEvent.Date;
        
        List<int> eventTypes = await _dbContext.EventTypes.Where(ev => ev.Recurring == true).Select(x=>x.ID).ToListAsync();
        return await _dbContext.Events
            .Where(x => x.DateEvent >= startOfDay || eventTypes.Contains(x.EventType))
            .ToListAsync(cancellationToken);
    }
 
}
