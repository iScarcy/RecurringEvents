import { Component, DestroyRef, Input, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Moment } from 'moment';
import * as moment from 'moment';
import { Store } from '@ngrx/store';
import { Observable, of } from 'rxjs';
import { IEvents } from 'src/app/models/interfaces/IEvents';
import { deleteEvent, updateEvent } from 'src/app/shared/store/events.actions';
import { AppStateModel } from 'src/app/shared/store/Global/AppState.model';
import { IEventOperationState, initialEventOperationState } from 'src/app/shared/store/events.model';
import { selectEventOperation } from 'src/app/shared/store/events.selector';
import { ConfirmComponent } from '../../dialog/confirm/confirm.component';

@Component({
  selector: 'app-event-card',
  templateUrl: './event-card.component.html',
  styleUrls: ['./event-card.component.scss']
})
export class EventCardComponent implements OnInit {
  @Input({ required: true }) event!: IEvents;

  editing = false;
  operation$: Observable<IEventOperationState> = of(initialEventOperationState);

  readonly form = new FormGroup({
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10), Validators.maxLength(400)]
    }),
    date: new FormControl<Moment | null>(null, Validators.required),
    time: new FormControl('', { nonNullable: true, validators: Validators.required })
  });

  constructor(
    private store: Store<AppStateModel>,
    private destroyRef: DestroyRef,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.operation$ = this.store.select(selectEventOperation(this.event));
    this.operation$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((operation) => {
      if (operation.updateStatus === 'success') {
        this.editing = false;
      }
    });
  }

  startEditing(): void {
    const eventDate = moment(this.event.date);
    this.form.setValue({
      description: this.event.description,
      date: eventDate.clone(),
      time: eventDate.format('HH:mm')
    });
    this.editing = true;
  }

  cancelEditing(): void {
    this.editing = false;
  }

  saveChanges(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { description, date, time } = this.form.getRawValue();
    if (!date) {
      return;
    }

    const [hours, minutes] = time.split(':').map(Number);
    this.store.dispatch(updateEvent({
      event: {
        ...this.event,
        description,
        date: date.clone().hour(hours).minute(minutes).second(0).millisecond(0).toDate()
      }
    }));
  }

  confirmDelete(): void {
    let dialogRef: MatDialogRef<ConfirmComponent>;
    const config: MatDialogConfig = {
      panelClass: 'dialog-responsive',
      disableClose: true,
      data: {
        message: 'Confermi la cancellazione di questo evento?',
        callback: () => {
          this.store.dispatch(deleteEvent({ event: this.event }));
          dialogRef.close();
        }
      }
    };

    dialogRef = this.dialog.open(ConfirmComponent, config);
  }
}
