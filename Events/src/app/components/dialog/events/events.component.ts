import { Component, OnInit } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { ConfirmComponent } from '../confirm/confirm.component';

import { DateAdapter, MAT_DATE_LOCALE } from '@angular/material/core';
import { RecurringEventsService } from 'src/app/services/recurring-events.service';
import { IEventType } from 'src/app/models/requests/IEventType';

@Component({
  selector: 'app-events',
  providers: [
    // The locale would typically be provided on the root module of your application. We do it at
    // the component level here, due to limitations of our example generation script.
   // { provide: DatePipe },
    { provide: MAT_DATE_LOCALE, useValue: 'it-IT' },

    // Moment can be provided globally to your app by adding `provideMomentDateAdapter`
    // to your app config. We provide it at the component level here, due to limitations
    // of our example generation script.
    
  ], 
  templateUrl: './events.component.html',
  styleUrls: ['./events.component.scss']
})
export class EventsComponent implements OnInit {
  eventTypes: IEventType[] = [];
  eventTypesError = '';
  
  constructor(
    private dialog: MatDialog,
    private eventsService: RecurringEventsService,
    private dateAdapter: DateAdapter<unknown>
  ){

  }

  ngOnInit(): void {
    this.eventsService.getEventTypes().subscribe({
      next: eventTypes => this.eventTypes = eventTypes,
      error: () => this.eventTypesError = 'Impossibile caricare i tipi di evento.'
    });
  }

  FC_eventType = new FormControl<number | null>(null, [
    Validators.required
  ]);

  FC_eventDescr = new FormControl('', [
      Validators.required,
      Validators.minLength(10),
      Validators.maxLength(40),
  ]);

  FC_data = new FormControl('',[
      Validators.required
  ])

  FC_time = new FormControl('00:00', [
    Validators.required
  ]);

  save(){
    const date = this.dateAdapter.format(this.FC_data.value!, 'YYYY-MM-DD');
    const dateEvent = `${date}T${this.FC_time.value}:00`;

    this.eventsService.addEvent({eventID: crypto.randomUUID(), eventType: this.FC_eventType.value!, dateEvent, description: this.FC_eventDescr.value!}).subscribe({
      complete:()=>{this.dialog.closeAll();}
    })        
  }

  getErrorMessage(): string {
    if (this.FC_eventDescr.hasError('required')) {
      return 'La descrizione è obbligatoria';
    }

    if (this.FC_eventDescr.hasError('minlength')) {
      return 'La descrizione deve avere almeno 10 caratteri';
    }
    if (this.FC_eventDescr.hasError('maxlength')) {
      return 'La descrizione può avere al massimo 400 caratteri';
    }

    return '';
  }

  getErrorDataMessage(): string {
    if (this.FC_data.hasError('required')) {
      return 'La data è obbligatoria';
    }
 
    return '';
  }

  openConfirmDialog(): void {
    
    let config: MatDialogConfig = {
      panelClass: "dialog-responsive",
      disableClose: true,
      data: {message: "Confermi la creazione di un nuovo evento ?", callback: () => this.save()}    
    }
  
    if(this.FC_eventType.valid && this.FC_eventDescr.valid && this.FC_data.valid && this.FC_time.valid){
      let dialogRef = this.dialog.open(ConfirmComponent, config);
    }
          
  }

}
