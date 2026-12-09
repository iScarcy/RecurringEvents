import { createReducer, on } from "@ngrx/store";
import { initialState } from "./events.state";
import {
    deleteEvent,
    deleteEventFailure,
    deleteEventSuccess,
    loadeventssuccess,
    updateEvent,
    updateEventFailure,
    updateEventSuccess
} from "./events.actions";
import { getEventOperationKey, IEventOperationState, EventRequestStatus } from "./events.model";

const operationState = (
    updateStatus: EventRequestStatus,
    deleteStatus: EventRequestStatus
): IEventOperationState => ({ updateStatus, deleteStatus });

const _eventsReducer = createReducer(
    initialState,

    on(updateEvent, (state, { event }) => ({
        ...state,
        eventOperations: {
            ...state.eventOperations,
            [getEventOperationKey(event)]: operationState('pending', 'idle')
        }
    })),
    on(updateEventSuccess, (state, { event }) => ({
        ...state,
        events: state.events.map((storedEvent) =>
            getEventOperationKey(storedEvent) === getEventOperationKey(event) ? event : storedEvent
        ),
        eventOperations: {
            ...state.eventOperations,
            [getEventOperationKey(event)]: operationState('success', 'idle')
        }
    })),
    on(updateEventFailure, (state, { event }) => ({
        ...state,
        eventOperations: {
            ...state.eventOperations,
            [getEventOperationKey(event)]: operationState('error', 'idle')
        }
    })),
    on(deleteEvent, (state, { event }) => ({
        ...state,
        eventOperations: {
            ...state.eventOperations,
            [getEventOperationKey(event)]: operationState('idle', 'pending')
        }
    })),
    on(deleteEventSuccess, (state, { event }) => {
        const eventOperations = { ...state.eventOperations };
        delete eventOperations[getEventOperationKey(event)];
        return {
            ...state,
            events: state.events.filter(
                (storedEvent) => getEventOperationKey(storedEvent) !== getEventOperationKey(event)
            ),
            eventOperations
        };
    }),
    on(deleteEventFailure, (state, { event }) => ({
        ...state,
        eventOperations: {
            ...state.eventOperations,
            [getEventOperationKey(event)]: operationState('idle', 'error')
        }
    })),
    on(loadeventssuccess, (state, action) => ({
        ...state,
        events: action.events
    }))
)

export function eventsReducer(state: any, action: any) {
    return _eventsReducer(state, action);
  }
 
 