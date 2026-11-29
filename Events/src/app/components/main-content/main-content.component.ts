import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Store } from '@ngrx/store';
import { Observable, take } from 'rxjs';
import { IEvents } from 'src/app/models/interfaces/IEvents';
import { RecurringEventsService } from 'src/app/services/recurring-events.service';
import { changeDateEvent, loadevents, loadeventsByDays, loadeventssuccess } from 'src/app/shared/store/events.actions';
import { IEventsModel, IEventTypeRequestModel } from 'src/app/shared/store/events.model';
import { selectEventsByType, selectEventsState } from 'src/app/shared/store/events.selector';
import { DateAdapter, MAT_DATE_LOCALE } from '@angular/material/core';

import { FormControl, FormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { IDaysEvents } from 'src/app/models/interfaces/IDaysEvents';
import { IChangeEventDate } from 'src/app/models/interfaces/IChangeEventDate';
import { DatePipe } from '@angular/common';
import { getRouterInfo } from 'src/app/shared/store/Router/Router.Selector';
import { AppStateModel } from 'src/app/shared/store/Global/AppState.model';
@Component({
  selector: 'app-main-content',
  providers: [
    // The locale would typically be provided on the root module of your application. We do it at
    // the component level here, due to limitations of our example generation script.
    { provide: DatePipe },
    { provide: MAT_DATE_LOCALE, useValue: 'it-IT' },

  ],
  
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-content.component.html',
  styleUrls: ['./main-content.component.scss'],
})
export class MainContentComponent implements OnInit {
  events: IEvents[] = [];
  mainLabel: string = "";
 
  today: Date = new Date();

  readonly range = new FormGroup({
    start: new FormControl<Date | null>(null),
    end: new FormControl<Date | null>(null),
  });


  events$ = new Observable<IEventsModel>();

  constructor(
    private store:Store<AppStateModel>,
    private dialog: MatDialog,
    private _datepipe: DatePipe,
    private changeDetectorRef: ChangeDetectorRef,
    private destroyRef: DestroyRef
  ) {}

  ngOnInit(): void {
   
   
    this.store.select(selectEventsState).pipe(take(1)).subscribe(({ events }) => {
      if (events.length === 0) {
        const request: IEventTypeRequestModel = {
          eventType: "all"
        };

        this.store.dispatch(loadevents({ data: request }));
      }
    });

    this.store.select(getRouterInfo).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(url =>{
      console.log("url:"+url); 
      if (url != null) {
       switch(url){
            case "birthdays": 
              this.events$ = this.store.select(selectEventsByType("Compleanno"));
            break;
            case "namedays": 
              this.events$ = this.store.select(selectEventsByType("Onomastico"));
              console.log("name")
            break;
            case "all":
              this.events$ = this.store.select(selectEventsState);
              break;
       }
        /*
        switch(url){
            case "birthdays": 
              this.viewCalendar = false;
              this.events$ = this.store.select(selectEventsByType("Compleanno"));
            break;
            case "all":
            case "namedays":
            case "events":
                
                this.viewCalendar = false;
                this.events$ = this.store.select(selectEventsState);
                var request: IEventTypeRequestModel = {
                  eventType: url
                };
                

                this.store.dispatch(loadevents({data: request}));
                break;
            case "days":
              this.viewCalendar = true;
              var daysRequest: IDaysEvents = {
                from: this.today,
                to: this.today
            }
            
            this.store.dispatch(loadeventsByDays({data: daysRequest}));
              break;
            case "":  
            case "today": 
              this.viewCalendar = false;
              console.log("today?");
      
              var daysRequest: IDaysEvents = {
                  from: this.today,
                  to: this.today
              }
              
              this.store.dispatch(loadeventsByDays({data: daysRequest}));
              break;
        }*/
        this.mainLabel = this.getMainLabel(url);
        this.changeDetectorRef.markForCheck();

      }
      /*else{
        this.viewCalendar = false;
        console.log("today?");
        this.mainLabel = this.getMainLabel("today");
        var daysRequest: IDaysEvents = {
            from: this.today,
            to: this.today
        }
        
       // this.store.dispatch(loadeventsByDays({data: daysRequest}));
      }
     */
     
    })

  }

    getMainLabel(pageUrl:string):string{
     
      switch(pageUrl){
        case "events":
        case "all":
          return "Tutti";
        case "namedays":
          return "Onomastici";
        case "birthdays": 
            return "Compleanni";          
        case "days":
          return "Range di date";
        
        default: return "Oggi: " + this._datepipe.transform(this.today, 'dd/MM/yyyy');
    }    
  }
  
  changeDateEmitterListener(event:IChangeEventDate){
    
    this.store.dispatch(changeDateEvent({data: event}));
  }

  public dateRangeChange(dateRangeStart: HTMLInputElement, dateRangeEnd: HTMLInputElement) {
    const dateStart:string   = dateRangeStart.value;
    const dateEnd : string   = dateRangeEnd.value;
    console.log(dateStart);
    console.log(dateEnd);
 
    let temp = dateStart.split('/').map(Number);
    
    let dateFrom = new Date(Date.UTC(temp[2], temp[1] - 1, temp[0]));

    temp = dateEnd.split('/').map(Number);
    
    let dataTo = new Date(Date.UTC(temp[2], temp[1] - 1, temp[0]));


    var daysRequest: IDaysEvents = {
      from: dateFrom,
      to: dataTo
    }
    
    this.store.dispatch(loadeventsByDays({data: daysRequest}));
  }

}
 

