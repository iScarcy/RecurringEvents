import { IDaysEvents } from "src/app/models/interfaces/IDaysEvents";
import { IEvents } from "src/app/models/interfaces/IEvents";

export type EventRequestStatus = 'idle' | 'pending' | 'success' | 'error';

export interface IEventOperationState {
    updateStatus: EventRequestStatus;
    deleteStatus: EventRequestStatus;
}

export interface IEventsModel {
    events: IEvents[];
    eventOperations: Record<string, IEventOperationState>;
}

export const initialEventOperationState: IEventOperationState = {
    updateStatus: 'idle',
    deleteStatus: 'idle'
};

export function getEventOperationKey(event: Pick<IEvents, 'codEvent' | 'typeID'>): string {
    return JSON.stringify([event.codEvent, event.typeID]);
}

export interface IEventTypeSummary {
    type: string;
    count: number;
}

export interface IMonthlyEventSummary {
    total: number;
    categories: IEventTypeSummary[];
}


export interface IStoreModel{
    data: IEventsModel,
    type:string
}


export interface IStoreRequest{
    type:string
}
export interface IEventTypeRequestModel {
    eventType:string
}

export interface IEventTypeStoreRequestModel extends IStoreRequest{
    data: IEventTypeRequestModel
}

export interface IDaysEventStoreRequestModel extends IStoreRequest{
    data: IDaysEvents
}