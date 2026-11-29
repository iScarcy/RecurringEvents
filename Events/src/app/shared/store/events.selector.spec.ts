import { EventActionResult } from 'src/app/models/enums/eventActionResult';
import { IEvents } from 'src/app/models/interfaces/IEvents';
import { AppStateModel } from './Global/AppState.model';
import { selectEventsByDate, selectMonthlyEventSummary } from './events.selector';

describe('event selectors for the dashboard', () => {
  const createEvent = (codEvent: string, type: string, date: string): IEvents => ({
    codEvent,
    type,
    date: new Date(date),
    description: codEvent,
    typeID: 0,
    entityTypeID: 0,
    eventActionResult: EventActionResult.None
  });

  it('selects recurring events by day and month', () => {
    const state: AppStateModel = {
      events: {
        events: [
          createEvent('birthday-2025', 'Compleanno', '2025-11-12T12:00:00'),
          createEvent('nameday-2026', 'Onomastico', '2026-11-12T12:00:00'),
          createEvent('other-day', 'Compleanno', '2026-11-13T12:00:00')
        ]
      }
    };

    const events = selectEventsByDate(new Date(2026, 10, 12))(state);

    expect(events.map((event) => event.codEvent)).toEqual([
      'birthday-2025',
      'nameday-2026'
    ]);
  });

  it('summarizes only events in the selected month and year', () => {
    const state: AppStateModel = {
      events: {
        events: [
          createEvent('birthday', 'Compleanno', '2026-11-12T12:00:00'),
          createEvent('nameday', 'Onomastico', '2026-11-19T12:00:00'),
          createEvent('previous-year', 'Compleanno', '2025-11-12T12:00:00'),
          createEvent('next-month', 'Compleanno', '2026-12-12T12:00:00')
        ]
      }
    };

    const summary = selectMonthlyEventSummary(new Date(2026, 10, 1))(state);

    expect(summary).toEqual({
      total: 2,
      categories: [
        { type: 'Compleanno', count: 1 },
        { type: 'Onomastico', count: 1 }
      ]
    });
  });
});
