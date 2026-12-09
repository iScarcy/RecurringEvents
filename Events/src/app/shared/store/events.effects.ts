import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { RecurringEventsService } from 'src/app/services/recurring-events.service';
import {
  deleteEvent,
  deleteEventFailure,
  deleteEventSuccess,
  LOAD_EVENTS,
  LOAD_EVENTS_BY_DAYS,
  loadeventssuccess,
  updateEvent,
  updateEventFailure,
  updateEventSuccess
} from './events.actions';
import { catchError, exhaustMap, map, mergeMap, of } from 'rxjs';
import { IDaysEventStoreRequestModel, IEventTypeStoreRequestModel } from './events.model';

function formatLocalDateTime(value: Date): string {
  const date = new Date(value);
  const pad = (part: number): string => String(part).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    + `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

@Injectable()
export class EventEffects {
  effects$ = createEffect(() =>
    this.action$.pipe(
      ofType(LOAD_EVENTS),
      exhaustMap((action: IEventTypeStoreRequestModel) => {
        return this.eventService.getEvents().pipe(
          map((data) => {
            return loadeventssuccess({ events: data });
          })
        );
      })
    )
  );

  eventsByDays$ = createEffect(() =>
    this.action$.pipe(
      ofType(LOAD_EVENTS_BY_DAYS),
      exhaustMap((action: IDaysEventStoreRequestModel) => {
        return this.eventService
          .getEventsByDays({ from: action.data.from, to: action.data.to })
          .pipe(
            map((data) => {
              return loadeventssuccess({ events: data });
            })
          );
      })
    )
  );
  updateEvent$ = createEffect(() =>
    this.action$.pipe(
      ofType(updateEvent),
      mergeMap(({ event }) => {
        const dateEvent = formatLocalDateTime(event.date);
        return this.eventService.updateEvent(event, {
          eventID: event.codEvent,
          eventType: event.typeID,
          dateEvent,
          description: event.description
        }).pipe(
          map(() => updateEventSuccess({ event })),
          catchError(() => of(updateEventFailure({ event })))
        );
      })
    )
  );

  deleteEvent$ = createEffect(() =>
    this.action$.pipe(
      ofType(deleteEvent),
      mergeMap(({ event }) => this.eventService.deleteEvent(event).pipe(
        map(() => deleteEventSuccess({ event })),
        catchError(() => of(deleteEventFailure({ event })))
      ))
    )
  );

  constructor(
    private action$: Actions,
    private eventService: RecurringEventsService   
  ) {}
}
