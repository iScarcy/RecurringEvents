import { createAction, props } from '@ngrx/store';
import { IEvents } from 'src/app/models/interfaces/IEvents';
import { IDaysEvents } from 'src/app/models/interfaces/IDaysEvents';
import { IEventTypeRequestModel } from './events.model';

export const LOAD_EVENTS_SUCCESS = '[Event page] load events success';
export const LOAD_EVENTS = '[Event page] load events';
export const LOAD_EVENTS_BY_DAYS = '[Event page] load events by days';

export const loadevents = createAction(LOAD_EVENTS, props<{ data: IEventTypeRequestModel }>());
export const loadeventsByDays = createAction(LOAD_EVENTS_BY_DAYS, props<{ data: IDaysEvents }>());
export const loadeventssuccess = createAction(LOAD_EVENTS_SUCCESS, props<{ events: IEvents[] }>());

export const updateEvent = createAction('[Event page] update event', props<{ event: IEvents }>());
export const updateEventSuccess = createAction('[Event page] update event success', props<{ event: IEvents }>());
export const updateEventFailure = createAction('[Event page] update event failure', props<{ event: IEvents }>());

export const deleteEvent = createAction('[Event page] delete event', props<{ event: IEvents }>());
export const deleteEventSuccess = createAction('[Event page] delete event success', props<{ event: IEvents }>());
export const deleteEventFailure = createAction('[Event page] delete event failure', props<{ event: IEvents }>());
