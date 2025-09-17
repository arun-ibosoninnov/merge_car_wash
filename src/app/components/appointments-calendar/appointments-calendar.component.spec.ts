import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FullCalendarModule } from '@fullcalendar/angular';

import { AppointmentsCalendarComponent } from './appointments-calendar.component';

describe('AppointmentsCalendarComponent', () => {
  let component: AppointmentsCalendarComponent;
  let fixture: ComponentFixture<AppointmentsCalendarComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ AppointmentsCalendarComponent ],
      imports: [ FullCalendarModule ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AppointmentsCalendarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with current date', () => {
    expect(component.currentDate).toBeInstanceOf(Date);
  });

  it('should default to month view', () => {
    expect(component.currentView).toBe('month');
  });

  it('should have sample appointments data', () => {
    expect(component.appointments.length).toBeGreaterThan(0);
  });

  it('should format events correctly', () => {
    const formattedEvents = component.getFormattedEvents();
    expect(formattedEvents.length).toBe(component.appointments.length);
    expect(formattedEvents[0]).toHaveProperty('id');
    expect(formattedEvents[0]).toHaveProperty('title');
    expect(formattedEvents[0]).toHaveProperty('date');
    expect(formattedEvents[0]).toHaveProperty('className');
  });

  it('should change view when changeView is called', () => {
    component.changeView('week');
    expect(component.currentView).toBe('week');
    
    component.changeView('day');
    expect(component.currentView).toBe('day');
    
    component.changeView('month');
    expect(component.currentView).toBe('month');
  });

  it('should return correct status icon', () => {
    expect(component.getStatusIcon('confirmed')).toBe('tabler:circle-check-filled');
    expect(component.getStatusIcon('rescheduled')).toBe('tabler:refresh');
    expect(component.getStatusIcon('cancelled')).toBe('tabler:refresh');
    expect(component.getStatusIcon('pending')).toBe('tabler:refresh');
  });

  it('should return current month and year as string', () => {
    const monthYear = component.currentMonthYear;
    expect(typeof monthYear).toBe('string');
    expect(monthYear).toMatch(/\w+ \d{4}/); // Format like "February 2025"
  });
});
