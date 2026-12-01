using MediatR;
using RecurringEvents.Domain.Entities;

namespace RecurringEvents.Application.DomainEvents
{
    public class SystemWasStarted : IRequest<IEnumerable<Event>>
    {
        public DateTime DateEvent  {get;} = DateTime.Now;
    }
}
