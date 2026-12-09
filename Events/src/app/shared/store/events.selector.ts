import { createFeatureSelector, createSelector } from "@ngrx/store";
import {
    IEventOperationState,
    IEventsModel,
    IMonthlyEventSummary,
    initialEventOperationState,
    getEventOperationKey
} from "./events.model";
import { IEvents } from "src/app/models/interfaces/IEvents";

export const selectEventsState = createFeatureSelector<IEventsModel>("events");

export const selectEventOperation = (event: Pick<IEvents, 'codEvent' | 'typeID'>) =>
    createSelector(selectEventsState, (state): IEventOperationState =>
        state.eventOperations[getEventOperationKey(event)] ?? initialEventOperationState
    );

export const selectEventsByType = (type: string) =>
    createSelector(selectEventsState, (state) =>
        ({
            ...state,
            events: state.events.filter((event) => event.type === type)
        })
    );

export const selectEventsByCurrentDate = (currentDate: Date = new Date()) =>
    createSelector(selectEventsState, (state) => {
        return {
            ...state,
            events: state.events.filter((event) => {
                const eventDate = new Date(event.date);

                return !Number.isNaN(eventDate.getTime())
                    && eventDate.getDate() === currentDate.getDate()
                    && eventDate.getMonth() === currentDate.getMonth();
            })
        };
    });

export const selectEventsByDate = (selectedDate: Date) =>
    createSelector(selectEventsState, (state) =>
        state.events.filter((event) => {
            const eventDate = new Date(event.date);

            return !Number.isNaN(eventDate.getTime())
                && eventDate.getDate() === selectedDate.getDate()
                && eventDate.getMonth() === selectedDate.getMonth();
        })
    );

export const selectEventsByMonth = (selectedMonth: Date) =>
    createSelector(selectEventsState, (state) =>
        state.events.filter((event) => {
            const eventDate = new Date(event.date);

            return !Number.isNaN(eventDate.getTime())
                && eventDate.getFullYear() === selectedMonth.getFullYear()
                && eventDate.getMonth() === selectedMonth.getMonth();
        })
    );

export const selectMonthlyEventSummary = (selectedMonth: Date) =>
    createSelector(selectEventsByMonth(selectedMonth), (events): IMonthlyEventSummary => {
        const counts = events.reduce<Record<string, number>>((summary, event) => {
            summary[event.type] = (summary[event.type] ?? 0) + 1;
            return summary;
        }, {});

        return {
            total: events.length,
            categories: Object.entries(counts)
                .map(([type, count]) => ({ type, count }))
                .sort((left, right) => left.type.localeCompare(right.type, 'it'))
        };
    });