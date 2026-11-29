import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  Inject,
  OnDestroy,
  OnInit,
  Renderer2,
  ViewChild
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { DateAdapter } from '@angular/material/core';
import { MatCalendar } from '@angular/material/datepicker';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { Moment } from 'moment';
import { BehaviorSubject, distinctUntilChanged, map, Observable, switchMap, take } from 'rxjs';
import { loadevents } from 'src/app/shared/store/events.actions';
import { IEvents } from 'src/app/models/interfaces/IEvents';
import { IEventTypeRequestModel, IMonthlyEventSummary } from 'src/app/shared/store/events.model';
import {
  selectEventsByDate,
  selectEventsState,
  selectMonthlyEventSummary
} from 'src/app/shared/store/events.selector';
import { AppStateModel } from 'src/app/shared/store/Global/AppState.model';

@Component({
  selector: 'app-events-dashboard',
  templateUrl: './events-dashboard.component.html',
  styleUrls: ['./events-dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EventsDashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild(MatCalendar)
  private calendar?: MatCalendar<Moment>;

  selectedDate: Moment;
  readonly selectedEvents$: Observable<IEvents[]>;
  readonly monthlySummary$: Observable<IMonthlyEventSummary>;
  readonly eventDateClass = (date: Moment): string => {
    const count = this.eventCountsByDate.get(this.getDateKey(
      this.dateAdapter.getYear(date),
      this.dateAdapter.getMonth(date),
      this.dateAdapter.getDate(date)
    ));

    return count ? `event-day event-count-${count}` : '';
  };

  private readonly selectedDateSubject: BehaviorSubject<Moment>;
  private readonly eventCountsByDate = new Map<string, number>();
  private eventCountStyles?: HTMLStyleElement;

  constructor(
    private store: Store<AppStateModel>,
    private dateAdapter: DateAdapter<Moment>,
    private changeDetectorRef: ChangeDetectorRef,
    private destroyRef: DestroyRef,
    private renderer: Renderer2,
    @Inject(DOCUMENT) private document: Document
  ) {
    this.selectedDate = this.dateAdapter.today();
    this.selectedDateSubject = new BehaviorSubject(this.selectedDate);
    this.selectedEvents$ = this.selectedDateSubject.pipe(
      switchMap((date) => this.store.select(selectEventsByDate(date.toDate())))
    );
    this.monthlySummary$ = this.selectedDateSubject.pipe(
      map((date) => date.toDate()),
      distinctUntilChanged((previous, current) =>
        previous.getFullYear() === current.getFullYear()
        && previous.getMonth() === current.getMonth()
      ),
      switchMap((month) => this.store.select(selectMonthlyEventSummary(month)))
    );
  }

  get selectedDateForDisplay(): Date {
    return this.selectedDate.toDate();
  }

  ngOnInit(): void {
    this.store.select(selectEventsState).pipe(take(1)).subscribe(({ events }) => {
      if (events.length === 0) {
        const request: IEventTypeRequestModel = { eventType: 'all' };
        this.store.dispatch(loadevents({ data: request }));
      }
    });

    this.store.select(selectEventsState).pipe(
      map(({ events }) => events),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((events) => {
      this.updateEventCounts(events);
      this.calendar?.updateTodaysDate();
      this.changeDetectorRef.markForCheck();
    });
  }

  ngAfterViewInit(): void {
    this.calendar?.stateChanges.pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => this.syncDateWithVisibleMonth());
  }

  ngOnDestroy(): void {
    if (this.eventCountStyles) {
      this.renderer.removeChild(this.document.head, this.eventCountStyles);
    }
  }

  onDateSelected(date: Moment | null): void {
    if (date) {
      this.setSelectedDate(date);
    }
  }

  private syncDateWithVisibleMonth(): void {
    if (!this.calendar) {
      return;
    }

    const activeDate = this.calendar.activeDate;
    const sameMonth = this.dateAdapter.getYear(activeDate) === this.dateAdapter.getYear(this.selectedDate)
      && this.dateAdapter.getMonth(activeDate) === this.dateAdapter.getMonth(this.selectedDate);

    if (sameMonth) {
      return;
    }

    const day = Math.min(
      this.dateAdapter.getDate(this.selectedDate),
      this.dateAdapter.getNumDaysInMonth(activeDate)
    );
    const dateInVisibleMonth = this.dateAdapter.createDate(
      this.dateAdapter.getYear(activeDate),
      this.dateAdapter.getMonth(activeDate),
      day
    );
    this.setSelectedDate(dateInVisibleMonth);
  }

  private setSelectedDate(date: Moment): void {
    this.selectedDate = date.clone();
    this.selectedDateSubject.next(this.selectedDate);
    this.changeDetectorRef.markForCheck();
  }

  private updateEventCounts(events: IEvents[]): void {
    this.eventCountsByDate.clear();

    for (const event of events) {
      const eventDate = new Date(event.date);
      if (Number.isNaN(eventDate.getTime())) {
        continue;
      }

      const key = this.getDateKey(
        eventDate.getFullYear(),
        eventDate.getMonth(),
        eventDate.getDate()
      );
      this.eventCountsByDate.set(key, (this.eventCountsByDate.get(key) ?? 0) + 1);
    }

    const countRules = [...new Set(this.eventCountsByDate.values())]
      .map((count) =>
        `.calendar-card .mat-calendar-body-cell.event-count-${count} `
        + `.mat-calendar-body-cell-content::after { content: "${count}"; }`
      )
      .join('\n');

    if (!this.eventCountStyles) {
      this.eventCountStyles = this.renderer.createElement('style') as HTMLStyleElement;
      this.renderer.appendChild(this.document.head, this.eventCountStyles);
    }

    this.renderer.setProperty(this.eventCountStyles, 'textContent', countRules);
  }

  private getDateKey(year: number, month: number, day: number): string {
    return `${year}-${month}-${day}`;
  }
}
