import { Component, OnInit, OnDestroy, OnChanges, SimpleChanges, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface CalendarDay {
  day: number;
  hours: string;
  isDisabled: boolean;
  isToday: boolean;
  isSelected: boolean;
}

export interface AttendanceData {
  date: string;
  hours: string;
  isPresent: boolean;
}

@Component({
  selector: 'app-attendance-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './attendance-calendar.component.html',
  styleUrls: ['./attendance-calendar.component.scss']
})
export class AttendanceCalendarComponent implements OnInit, OnDestroy, OnChanges {
  @Input() attendanceData: AttendanceData[] = [];
  @Input() currentMonth: Date = new Date();
  @Input() selectedDate: Date | null = null;
  @Output() dateSelected = new EventEmitter<Date>();
  @Output() monthChanged = new EventEmitter<Date>();

  calendarDays: CalendarDay[] = [];
  currentMonthName: string = '';
  currentYear: number = 0;

  weekdays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  ngOnInit(): void {
    this.updateCalendar();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['attendanceData'] || changes['currentMonth'] || changes['selectedDate']) {
      this.updateCalendar();
    }
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }

  updateCalendar(): void {
    this.currentMonthName = this.currentMonth.toLocaleDateString('en-US', { month: 'short' });
    this.currentYear = this.currentMonth.getFullYear();
    this.generateCalendarDays();
  }

  generateCalendarDays(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    // Get first day of month and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Get previous month's days to fill the grid
    const prevMonth = new Date(year, month - 1, 0);
    const daysInPrevMonth = prevMonth.getDate();
    
    this.calendarDays = [];
    
    // Add previous month's trailing days
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      this.calendarDays.push({
        day,
        hours: '',
        isDisabled: true,
        isToday: false,
        isSelected: false
      });
    }
    
    // Add current month's days
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
      const currentDate = new Date(year, month, day);
      const isToday = this.isSameDay(currentDate, today);
      const isSelected = this.selectedDate ? this.isSameDay(currentDate, this.selectedDate) : false;
      const isFutureDate = currentDate > today; // Disable dates after today
      
      // Find attendance data for this day
      const attendance = this.attendanceData.find(data => 
        this.isSameDay(new Date(data.date), currentDate)
      );
      
      this.calendarDays.push({
        day,
        hours: attendance?.hours || '00:00',
        isDisabled: isFutureDate, // Disable future dates
        isToday,
        isSelected
      });
    }
    
    // Add next month's leading days to complete the grid
    const remainingDays = 42 - this.calendarDays.length; // 6 weeks * 7 days
    for (let day = 1; day <= remainingDays; day++) {
      this.calendarDays.push({
        day,
        hours: '',
        isDisabled: true,
        isToday: false,
        isSelected: false
      });
    }
    
  }

  private isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }

  navigateMonth(direction: 'prev' | 'next'): void {
    const newMonth = new Date(this.currentMonth);
    if (direction === 'prev') {
      newMonth.setMonth(newMonth.getMonth() - 1);
    } else {
      newMonth.setMonth(newMonth.getMonth() + 1);
    }
    
    this.currentMonth = newMonth;
    this.updateCalendar();
    this.monthChanged.emit(this.currentMonth);
  }

  selectDate(day: CalendarDay): void {
    if (day.isDisabled) return;
    
    const selectedDate = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth(), day.day);
    this.selectedDate = selectedDate;
    
    // Update selection state
    this.calendarDays.forEach(d => d.isSelected = false);
    day.isSelected = true;
    
    this.dateSelected.emit(selectedDate);
  }

  getMonthYearDisplay(): string {
    return `${this.currentMonthName} ${this.currentYear}`;
  }

  onDayClick(day: CalendarDay): void {
    this.selectDate(day);
  }
}
