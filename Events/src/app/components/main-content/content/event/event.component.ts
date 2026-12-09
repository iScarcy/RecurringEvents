import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { IEvents } from '../../../../models/interfaces/IEvents';
import { EventActionResult } from 'src/app/models/enums/eventActionResult';



@Component({
  selector: 'app-event',
  templateUrl: './event.component.html',
  styleUrls: ['./event.component.scss']
})
export class EventComponent implements OnInit {

  
  constructor(){    
  }

  dateEvent:Date = new Date;
  
  ngOnInit(): void {
      this.dateEvent = this.event.date;
      
  }


  @Input() event:IEvents = {
    codEvent:"",
    type: "",
    date: new Date,
    description: '',
    typeID: 0,
    entityTypeID	: 0,
    eventActionResult : EventActionResult.None
  }  ;


  @Output() public eventUpdated = new EventEmitter<IEvents>();

  public getEventType(type:number):string
  {
    switch(type)
    {
      case 0: return "Compleanno";
      case 1: return "Onomastico";
      case 2: return "Anniversario";
      default: return "Error"
    }
  }


  public changeDate(event:IEvents, dataEvent: Date):void{
    this.eventUpdated.emit({
      ...this.event,
      date: dataEvent
    });
  }

  
}
