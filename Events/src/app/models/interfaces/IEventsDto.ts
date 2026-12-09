export interface IEventsDto{
    eventID:string,
    dateEvent: Date,
    description: string,
    eventTypeID : number,
    eventType : string,
    entityTypeID     : number,
    editable:boolean
}