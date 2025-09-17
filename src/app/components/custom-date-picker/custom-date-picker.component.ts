import { Component, OnInit, Input, Output, EventEmitter, forwardRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule, FormControl } from '@angular/forms';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { trigger, transition, style, animate } from '@angular/animations';

export interface TimeSlot {
  time: string;
  displayTime: string;
  available: boolean;
}

@Component({
  selector: 'app-custom-date-picker',
  templateUrl: './custom-date-picker.component.html',
  styleUrls: ['./custom-date-picker.component.scss'],
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, CalendarModule, ButtonModule],
  animations: [
    trigger('slideInOut', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('200ms ease-in', style({ opacity: 0, transform: 'translateY(-10px)' }))
      ])
    ])
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CustomDatePickerComponent),
      multi: true
    }
  ]
})
export class CustomDatePickerComponent implements OnInit, ControlValueAccessor {
  @Input() placeholder: string = 'Select date and time';
  @Input() showTime: boolean = true;
  @Input() disabled: boolean = false;
  @Input() minDate: Date | null = null;
  @Input() maxDate: Date | null = null;
  @Input() timeSlots: TimeSlot[] = [];
  @Input() selectedTimeSlot: string = '';
  
  @Output() dateTimeChange = new EventEmitter<Date>();
  @Output() timeSlotChange = new EventEmitter<string>();

  isOpen: boolean = false;
  selectedDate: Date | null = null;
  selectedTime: string = '';
  currentMonth: Date = new Date();
  
  // Calendar properties
  weekDays: string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  calendarDays: any[] = [];
  
  // ControlValueAccessor properties
  private onChange: (value: Date | null) => void = () => {};
  private onTouched: () => void = () => {};

  // Default time slots if none provided
  defaultTimeSlots: TimeSlot[] = [
    { time: '00:00', displayTime: '12:00 AM', available: true },
    { time: '00:30', displayTime: '12:30 AM', available: true },
    { time: '01:00', displayTime: '01:00 AM', available: true },
    { time: '01:30', displayTime: '01:30 AM', available: true },
    { time: '02:00', displayTime: '02:00 AM', available: true },
    { time: '02:30', displayTime: '02:30 AM', available: true },
    { time: '03:00', displayTime: '03:00 AM', available: true },
    { time: '03:30', displayTime: '03:30 AM', available: true },
    { time: '04:00', displayTime: '04:00 AM', available: true },
    { time: '04:30', displayTime: '04:30 AM', available: true },
    { time: '05:00', displayTime: '05:00 AM', available: true },
    { time: '05:30', displayTime: '05:30 AM', available: true },
    { time: '06:00', displayTime: '06:00 AM', available: true },
    { time: '06:30', displayTime: '06:30 AM', available: true },
    { time: '07:00', displayTime: '07:00 AM', available: true },
    { time: '07:30', displayTime: '07:30 AM', available: true },
    { time: '08:00', displayTime: '08:00 AM', available: true },
    { time: '08:30', displayTime: '08:30 AM', available: true },
    { time: '09:00', displayTime: '09:00 AM', available: true },
    { time: '09:30', displayTime: '09:30 AM', available: true },
    { time: '10:00', displayTime: '10:00 AM', available: true },
    { time: '10:30', displayTime: '10:30 AM', available: true },
    { time: '11:00', displayTime: '11:00 AM', available: true },
    { time: '11:30', displayTime: '11:30 AM', available: true },
    { time: '12:00', displayTime: '12:00 PM', available: true },
    { time: '12:30', displayTime: '12:30 PM', available: true },
    { time: '13:00', displayTime: '01:00 PM', available: true },
    { time: '13:30', displayTime: '01:30 PM', available: true },
    { time: '14:00', displayTime: '02:00 PM', available: true },
    { time: '14:30', displayTime: '02:30 PM', available: true },
    { time: '15:00', displayTime: '03:00 PM', available: true },
    { time: '15:30', displayTime: '03:30 PM', available: true },
    { time: '16:00', displayTime: '04:00 PM', available: true },
    { time: '16:30', displayTime: '04:30 PM', available: true },
    { time: '17:00', displayTime: '05:00 PM', available: true },
    { time: '17:30', displayTime: '05:30 PM', available: true },
    { time: '18:00', displayTime: '06:00 PM', available: true },
    { time: '18:30', displayTime: '06:30 PM', available: true },
    { time: '19:00', displayTime: '07:00 PM', available: true },
    { time: '19:30', displayTime: '07:30 PM', available: true },
    { time: '20:00', displayTime: '08:00 PM', available: true },
    { time: '20:30', displayTime: '08:30 PM', available: true },
    { time: '21:00', displayTime: '09:00 PM', available: true },
    { time: '21:30', displayTime: '09:30 PM', available: true },
    { time: '22:00', displayTime: '10:00 PM', available: true },
    { time: '22:30', displayTime: '10:30 PM', available: true },
    { time: '23:00', displayTime: '11:00 PM', available: true },
    { time: '23:30', displayTime: '11:30 PM', available: true }
  ];

  constructor() {}

  ngOnInit(): void {
    // Use provided time slots or default ones
    if (this.timeSlots.length === 0) {
      this.timeSlots = this.defaultTimeSlots;
    }
    this.generateCalendarDays();
  }

  // ControlValueAccessor implementation
  writeValue(value: Date | null): void {
    this.selectedDate = value;
    if (value) {
      this.selectedTime = this.formatTime(value);
    }
  }

  registerOnChange(fn: (value: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  togglePicker(): void {
    if (!this.disabled) {
      this.isOpen = !this.isOpen;
      if (this.isOpen) {
        this.positionDropdown();
      }
      this.onTouched();
    }
  }

  private positionDropdown(): void {
    setTimeout(() => {
      const inputElement = document.querySelector('.custom-date-picker .date-picker-input') as HTMLElement;
      const dropdownElement = document.querySelector('.custom-date-picker .date-picker-dropdown') as HTMLElement;
      
      if (inputElement && dropdownElement) {
        const rect = inputElement.getBoundingClientRect();
        const dropdownHeight = dropdownElement.offsetHeight;
        const viewportHeight = window.innerHeight;
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;
        
        // Check if mobile (screen width < 768px)
        if (window.innerWidth < 768) {
          // Center on mobile
          dropdownElement.style.top = '50%';
          dropdownElement.style.left = '50%';
          dropdownElement.style.transform = 'translate(-50%, -50%)';
        } else {
          // Check if there's enough space below the input
          if (spaceBelow >= dropdownHeight + 10) {
            // Position below the input
            dropdownElement.style.top = (rect.bottom + 4) + 'px';
            dropdownElement.style.left = rect.left + 'px';
            dropdownElement.style.transform = 'none';
          } else if (spaceAbove >= dropdownHeight + 10) {
            // Position above the input
            dropdownElement.style.top = (rect.top - dropdownHeight - 4) + 'px';
            dropdownElement.style.left = rect.left + 'px';
            dropdownElement.style.transform = 'none';
          } else {
            // If not enough space above or below, center it
            dropdownElement.style.top = '50%';
            dropdownElement.style.left = '50%';
            dropdownElement.style.transform = 'translate(-50%, -50%)';
          }
          
          // Ensure dropdown doesn't overflow horizontally
          const dropdownWidth = dropdownElement.offsetWidth;
          const viewportWidth = window.innerWidth;
          const currentLeft = parseInt(dropdownElement.style.left);
          
          if (currentLeft + dropdownWidth > viewportWidth) {
            dropdownElement.style.left = (viewportWidth - dropdownWidth - 10) + 'px';
          }
          
          // Ensure dropdown doesn't go too far left
          if (currentLeft < 10) {
            dropdownElement.style.left = '10px';
          }
        }
      }
    }, 0);
  }

  onDateSelect(date: Date): void {
    // Check if the date is in the past
    if (this.isPastDate(date)) {
      return; // Don't allow selection of past dates
    }
    this.selectedDate = date;
    this.updateValue();
  }

  onTimeSelect(timeSlot: TimeSlot): void {
    if (timeSlot.available && !this.isPastTime(timeSlot.time)) {
      this.selectedTime = timeSlot.time;
      this.updateValue();
    }
  }

  private updateValue(): void {
    if (this.selectedDate && this.selectedTime) {
      const [hours, minutes] = this.selectedTime.split(':').map(Number);
      const dateTime = new Date(this.selectedDate);
      dateTime.setHours(hours, minutes, 0, 0);
      
      this.onChange(dateTime);
      this.dateTimeChange.emit(dateTime);
      this.timeSlotChange.emit(this.selectedTime);
    }
  }

  private formatTime(date: Date): string {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  getDisplayValue(): string {
    if (!this.selectedDate) {
      return this.placeholder;
    }
    
    const dateStr = this.selectedDate.toLocaleDateString();
    if (this.selectedTime) {
      const timeSlot = this.timeSlots.find(slot => slot.time === this.selectedTime);
      return `${dateStr} ${timeSlot?.displayTime || this.selectedTime}`;
    }
    return dateStr;
  }

  clearSelection(): void {
    this.selectedDate = null;
    this.selectedTime = '';
    this.onChange(null);
    this.dateTimeChange.emit(null as any);
    this.timeSlotChange.emit('');
  }

  applySelection(): void {
    this.isOpen = false;
    this.updateValue();
  }

  isTimeSlotSelected(timeSlot: TimeSlot): boolean {
    return this.selectedTime === timeSlot.time;
  }

  // Close picker when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.custom-date-picker')) {
      this.isOpen = false;
    }
  }

  // Calendar navigation methods
  previousMonth(): void {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() - 1, 1);
    this.generateCalendarDays();
  }

  nextMonth(): void {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + 1, 1);
    this.generateCalendarDays();
  }

  getCurrentMonthYear(): string {
    return this.currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  generateCalendarDays(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (6 - lastDay.getDay()));
    
    this.calendarDays = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      this.calendarDays.push({
        date: new Date(currentDate),
        dayNumber: currentDate.getDate(),
        isCurrentMonth: currentDate.getMonth() === month
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

  }

  isSelectedDate(date: Date): boolean {
    if (!this.selectedDate) return false;
    return date.toDateString() === this.selectedDate.toDateString();
  }

  isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  isPastDate(date: Date): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Reset time to start of day
    const compareDate = new Date(date);
    compareDate.setHours(0, 0, 0, 0); // Reset time to start of day
    return compareDate < today;
  }

  isPastTime(time: string): boolean {
    if (!this.selectedDate || !this.isToday(this.selectedDate)) {
      return false; // Only check past time for today
    }
    
    const now = new Date();
    const [hours, minutes] = time.split(':').map(Number);
    const selectedDateTime = new Date();
    selectedDateTime.setHours(hours, minutes, 0, 0);
    
    return selectedDateTime <= now;
  }

  isDateDisabled(date: Date): boolean {
    return this.isPastDate(date);
  }

  isTimeSlotDisabled(timeSlot: TimeSlot): boolean {
    return !timeSlot.available || this.isPastTime(timeSlot.time);
  }
}