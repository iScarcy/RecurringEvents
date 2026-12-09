import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { IEvents } from '../models/interfaces/IEvents';
import { AppConfigService } from '../app.constant';
import { IDaysEvents } from '../models/interfaces/IDaysEvents';
import { EventActionResult } from '../models/enums/eventActionResult';
 
import { INewEventRequest } from '../models/requests/INewEventRequest';
import { IEventsDto } from '../models/interfaces/IEventsDto';
import { IEventType } from '../models/requests/IEventType';

@Injectable({
  providedIn: 'root'
})
export class RecurringEventsService {
  
  constructor(private httpEvents: HttpClient, private config: AppConfigService) { }

  

  getEvents():Observable<IEvents[]>{
    return this.httpEvents.get<IEventsDto[]>(this.config.baseApiUrl).pipe(
      map(events => events.map(event => ({codEvent: event.eventID, type:event.eventType, date: event.dateEvent, description: event.description, typeID: event.eventTypeID, entityTypeID: event.entityTypeID, editable: event.editable, eventActionResult: EventActionResult.None})))
    );
  }

  getEventsByDays(request:IDaysEvents ):Observable<IEvents[]>{
    
    const body = {
      from: request.from,
      to: request.to
    }
    
   return this.httpEvents.put<Array<IEventsDto>>(this.config.baseApiUrl+"days", body).pipe(
     map(events => events.map(event => ({codEvent: event.eventID, type:event.eventType, date: event.dateEvent, description: event.description, typeID: event.eventTypeID, entityTypeID: event.entityTypeID, editable: event.editable, eventActionResult: EventActionResult.None})))
    );
  }

  
  getEventTypes():Observable<IEventType[]>{
    return this.httpEvents.get<IEventType[]>(this.config.baseApiUrl+"types").pipe(
      map(types => types
        .filter(type => type.entityType == null)
        .map(type => ({id: type.id, eventType: type.eventType, entityType: type.entityType, recurring: type.recurring})))
    );
  }

  addEvent(request:INewEventRequest){
    
    return this.httpEvents.post(this.config.baseApiUrl, request);
 }

  updateEvent(event: IEvents, request: INewEventRequest) {
    const params = new HttpParams()
      .set('objID', event.codEvent)
      .set('eventTypeID', event.typeID);

    return this.httpEvents.patch<void>(this.config.baseApiUrl, request, { params });
  }

  deleteEvent(event: IEvents) {
    const params = new HttpParams()
      .set('objID', event.codEvent)
      .set('eventTypeID', event.typeID);

    return this.httpEvents.delete<void>(this.config.baseApiUrl, { params });
  }
}
