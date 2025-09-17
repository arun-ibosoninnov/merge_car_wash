import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, transition, style, animate } from '@angular/animations';
import { Subject, takeUntil } from 'rxjs';

import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { AttendanceCalendarComponent, AttendanceData } from '../components/attendance-calendar/attendance-calendar.component';
import { SuccessToastComponent } from '../shared/components/success-toast/success-toast.component';
import { RoleService } from '../services/role.service';
import { UserRole } from '../shared/types/role.interface';
import { AttendanceService, AttendanceRecord, WorkHours, BreakHours } from '../services/attendance.service';
import { AuthService } from '../services/auth.service';
import { MessageService } from 'primeng/api';

// Constants
const TOAST_AUTO_HIDE_DELAY = 3000;
const WORK_HOURS_UPDATE_INTERVAL = 60000; // 1 minute
const DEFAULT_HOURS = '0h 0m';
const DEFAULT_BREAK_HOURS = '0m';
const DEFAULT_CALENDAR_HOURS = '00:00';

// Time periods for greeting
const MORNING_START = 5;
const AFTERNOON_START = 12;
const EVENING_START = 17;
const NIGHT_START = 20;
const NIGHT_END = 5;

// Image paths
const ATTENDANCE_IMAGES = {
  DAY: '/assets/images/attendance/check-in.png',
  NIGHT: '/assets/images/attendance/night_cloud.png'
} as const;

// Interfaces
interface AttendanceTimeRecord {
  type: 'In' | 'Out';
  time: string;
  sessionIndex?: number;
}

interface DailySummary {
  totalHours: string;
  breakHours: string;
  records: AttendanceTimeRecord[];
}

type ToastType = 'checkin' | 'checkout';
type AttendanceType = 'In' | 'Out';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [
    CommonModule,
    SideNavComponent,
    HeaderComponent,
    AttendanceCalendarComponent,
    SuccessToastComponent
  ],
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.scss'],
  animations: [
    trigger('fadeInOut', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(10px)' }),
        animate('300ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 1, transform: 'translateY(0)' }))
      ]),
      transition(':leave', [
        animate('200ms cubic-bezier(0.4, 0, 0.2, 1)', style({ opacity: 0, transform: 'translateY(-10px)' }))
      ])
    ])
  ]
})
export class AttendanceComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  
  // User and role data
  userRole: UserRole | null = null;
  userName = 'User';
  greeting = 'Good morning';

  // Attendance state
  currentAttendance: AttendanceRecord | null = null;
  isCheckedIn = false;
  isLoading = false;
  isInitialLoadComplete = false;

  // Toast state
  showSuccessToast = false;
  toastType: ToastType = 'checkin';

  // Time tracking
  currentWorkHours = DEFAULT_HOURS;
  currentBreakHours = DEFAULT_BREAK_HOURS;
  hoursClocked = DEFAULT_HOURS;
  breakHours = DEFAULT_BREAK_HOURS;

  // Calendar data
  attendanceData: AttendanceData[] = [];
  attendanceRecords: AttendanceRecord[] = [];
  selectedDate = new Date();
  currentMonth = new Date();

  // Daily summary
  dailySummary: DailySummary = {
    totalHours: DEFAULT_HOURS,
    breakHours: DEFAULT_BREAK_HOURS,
    records: []
  };

  constructor(
    private readonly roleService: RoleService,
    private readonly attendanceService: AttendanceService,
    private readonly authService: AuthService,
    private readonly messageService: MessageService
  ) {}

  /**
   * Initialize component and load initial data
   */
  ngOnInit(): void {
    this.userRole = this.roleService.getCurrentUserRole();
    this.setUserInfo();
    this.setGreeting();
    this.initializeAttendance();
    this.loadCalendarData();
  }

  /**
   * Clean up subscriptions to prevent memory leaks
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Public getters for template
  get currentDateString(): string {
    return new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric' 
    });
  }

  get currentTimeString(): string {
    return new Date().toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  }

  get selectedDateString(): string {
    return this.selectedDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
  }

  get buttonText(): string {
    return this.isCheckedIn ? 'Check Out' : 'Check In';
  }

  get toastTitle(): string {
    return this.toastType === 'checkin' ? 'Checked In!' : 'Checked Out!';
  }

  get toastMessage(): string {
    return this.toastType === 'checkin' 
      ? "You're now clocked in and ready." 
      : "You're clocked out. See you next time.";
  }

  get greetingText(): string {
    return `${this.greeting}, ${this.userName}!`;
  }

  get attendanceImage(): string {
    const hour = new Date().getHours();
    return (hour >= NIGHT_START || hour < NIGHT_END) 
      ? ATTENDANCE_IMAGES.NIGHT 
      : ATTENDANCE_IMAGES.DAY;
  }

  get dailyRecords(): AttendanceTimeRecord[] {
    return this.dailySummary.records;
  }

  get totalHours(): string {
    return this.dailySummary.totalHours;
  }

  get breakHoursDisplay(): string {
    return this.dailySummary.breakHours;
  }

  calculateHours(outRecord: AttendanceTimeRecord, inRecord: AttendanceTimeRecord): string {
    if (outRecord.sessionIndex === undefined) {
      return DEFAULT_HOURS;
    }

    const attendanceRecord = this.findAttendanceRecordForDate(this.selectedDate);
    if (!attendanceRecord?.sessions || attendanceRecord.sessions.length <= outRecord.sessionIndex) {
      return DEFAULT_HOURS;
    }

    const session = attendanceRecord.sessions[outRecord.sessionIndex];
    const workHours = this.getSessionField(session, 'work_hours', 'session_work_hours');
    const checkOut = this.getSessionField(session, 'check_out', 'session_check_out');
    
    if (!workHours) {
      return DEFAULT_HOURS;
    }

    // Handle active sessions
    if (!checkOut && outRecord.time === 'Active') {
      return 'Active';
    }

    return this.formatSessionWorkHours(workHours);
  }

  // Event handlers
  /**
   * Handle date selection from calendar
   */
  onDateSelected(date: Date): void {
    this.selectedDate = date;
    this.updateDailySummary(date);
  }

  /**
   * Handle month change from calendar
   */
  onMonthChanged(date: Date): void {
    this.currentMonth = date;
    this.loadCalendarData();
  }

  /**
   * Handle toast close event
   */
  onToastClose(): void {
    this.showSuccessToast = false;
  }

  /**
   * Handle clock in action
   */
  clockIn(): void {
    if (this.isLoading) return;
    
    this.isLoading = true;
    this.attendanceService.clockIn()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.status) {
            this.handleSuccessfulClockIn();
          } else {
            this.showErrorMessage('Failed to check in', response.message);
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.showErrorMessage('Failed to check in. Please try again.', error.error?.message);
        }
      });
  }

  /**
   * Handle clock out action
   */
  clockOut(): void {
    if (this.isLoading) return;
    
    this.isLoading = true;
    this.attendanceService.clockOut()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.status) {
            this.handleSuccessfulClockOut();
          } else {
            this.showErrorMessage('Failed to check out', response.message);
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.showErrorMessage('Failed to check out. Please try again.', error.error?.message);
        }
      });
  }

  // Private methods
  private initializeAttendance(): void {
    this.attendanceService.currentAttendance$
      .pipe(takeUntil(this.destroy$))
      .subscribe(attendance => {
        this.currentAttendance = attendance;
        if (attendance) {
          this.updateHoursFromAttendance(attendance);
          this.isCheckedIn = attendance.work_status === 'checked_in';
        }
      });

    this.attendanceService.isCheckedIn$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isCheckedIn => {
        this.isCheckedIn = isCheckedIn;
        if (isCheckedIn && this.currentAttendance) {
          this.calculateWorkHours();
        }
      });

    this.loadCurrentAttendanceStatus();
  }

  private loadCurrentAttendanceStatus(): void {
    this.attendanceService.getCurrentAttendanceStatus()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.status && response.data && response.data.length > 0) {
            this.updateTodaysTotals(response.data);
          }
          this.isInitialLoadComplete = true;
        },
        error: (error) => {
          console.error('Error loading current attendance status:', error);
          this.loadTodaysAttendance();
        }
      });
  }

  private loadTodaysAttendance(): void {
    this.attendanceService.getTodaysAttendance()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            this.attendanceService.updateAttendanceStatus(response.data);
            this.updateTodaysTotals([response.data]);
          }
          this.isInitialLoadComplete = true;
        },
        error: (error) => {
          console.error('Error loading today\'s attendance:', error);
          this.isInitialLoadComplete = true;
        }
      });
  }

  private loadCalendarData(): void {
    const startDate = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth(), 1);
    const endDate = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + 1, 0);
    
    const startDateStr = startDate.toISOString().split('T')[0];
    const endDateStr = endDate.toISOString().split('T')[0];
    
    this.attendanceService.getAttendanceForPeriod(startDateStr, endDateStr)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.status && response.data) {
            this.attendanceRecords = response.data;
            this.attendanceData = this.transformAttendanceDataForCalendar(response.data);
          } else {
            this.attendanceData = [];
            this.attendanceRecords = [];
          }
          this.updateDailySummary(this.selectedDate);
        },
        error: (error) => {
          console.error('Error loading calendar data:', error);
          this.attendanceData = [];
          this.updateDailySummary(this.selectedDate);
        }
      });
  }

  private handleSuccessfulClockIn(): void {
    this.isCheckedIn = true;
    this.toastType = 'checkin';
    this.showSuccessToast = true;
    this.updateCurrentTime();
    this.loadCurrentAttendanceStatus();
    this.autoHideToast();
  }

  private handleSuccessfulClockOut(): void {
    this.isCheckedIn = false;
    this.toastType = 'checkout';
    this.showSuccessToast = true;
    this.updateCurrentTime();
    this.loadCurrentAttendanceStatus();
    this.autoHideToast();
  }

  private autoHideToast(): void {
    setTimeout(() => {
      this.showSuccessToast = false;
    }, TOAST_AUTO_HIDE_DELAY);
  }

  private showErrorMessage(title: string, message?: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: message || title
    });
  }

  private updateCurrentTime(): void {
    if (this.isCheckedIn) {
      this.calculateWorkHours();
    }
  }

  private updateHoursFromAttendance(attendance: AttendanceRecord): void {
    if (attendance.work_hours) {
      this.currentWorkHours = this.formatWorkHours(attendance.work_hours);
    }
    
    if (attendance.break_hours && typeof attendance.break_hours === 'object') {
      this.currentBreakHours = this.formatBreakHours(attendance.break_hours);
    }
  }

  private updateTodaysTotals(attendanceRecords: AttendanceRecord[]): void {
    const today = new Date().toISOString().split('T')[0];
    const todaysRecord = attendanceRecords.find(record => 
      record.date.split('T')[0] === today
    );
    
    if (todaysRecord) {
      this.hoursClocked = this.formatWorkHours(todaysRecord.work_hours);
      this.breakHours = this.formatBreakHours(todaysRecord.break_hours);
    } else {
      this.hoursClocked = DEFAULT_HOURS;
      this.breakHours = DEFAULT_BREAK_HOURS;
    }
  }

  private updateDailySummary(date: Date): void {
    const attendanceRecord = this.findAttendanceRecordForDate(date);
    
    if (attendanceRecord?.sessions) {
      this.populateDailySummaryFromSessions(attendanceRecord);
    } else {
      this.dailySummary = {
        totalHours: DEFAULT_HOURS,
        breakHours: DEFAULT_BREAK_HOURS,
        records: []
      };
    }
  }

  private findAttendanceRecordForDate(date: Date): AttendanceRecord | undefined {
    const selectedDateString = this.formatDateForComparison(date);
    return this.attendanceRecords.find(record => {
      const recordDateString = this.formatDateForComparison(new Date(record.date));
      return recordDateString === selectedDateString;
    });
  }

  private populateDailySummaryFromSessions(attendanceRecord: AttendanceRecord): void {
    const sessions = attendanceRecord.sessions || [];
    const records: AttendanceTimeRecord[] = [];
    
    sessions.forEach((session, sessionIndex) => {
      const checkIn = this.getSessionField(session, 'check_in', 'session_check_in');
      const checkOut = this.getSessionField(session, 'check_out', 'session_check_out');
      
      if (checkIn) {
        records.push({
          type: 'In',
          time: this.formatTimeForDisplay(checkIn),
          sessionIndex: sessionIndex
        });
      }
      
      if (checkOut) {
        records.push({
          type: 'Out',
          time: this.formatTimeForDisplay(checkOut),
          sessionIndex: sessionIndex
        });
      } else if (checkIn && !checkOut) {
        records.push({
          type: 'Out',
          time: 'Active',
          sessionIndex: sessionIndex
        });
      }
    });

    this.dailySummary = {
      totalHours: this.formatWorkHours(attendanceRecord.work_hours),
      breakHours: this.formatBreakHours(attendanceRecord.break_hours),
      records: records
    };
  }

  private transformAttendanceDataForCalendar(attendanceRecords: AttendanceRecord[]): AttendanceData[] {
    return attendanceRecords.map(record => ({
      date: record.date.split('T')[0],
      hours: this.formatWorkHoursForCalendar(record.work_hours),
      isPresent: record.status === 'present'
    }));
  }

  private setUserInfo(): void {
    const user = this.authService.user();
    if (user?.name) {
      this.userName = user.name;
    }
  }

  private setGreeting(): void {
    const currentHour = new Date().getHours();
    
    if (currentHour >= MORNING_START && currentHour < AFTERNOON_START) {
      this.greeting = 'Good morning';
    } else if (currentHour >= AFTERNOON_START && currentHour < EVENING_START) {
      this.greeting = 'Good afternoon';
    } else {
      this.greeting = 'Good evening';
    }
  }

  private calculateWorkHours(): void {
    if (!this.currentAttendance?.check_in) return;
    
    const now = new Date();
    const checkInDate = new Date(this.currentAttendance.check_in);
    const diffMs = now.getTime() - checkInDate.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    this.currentWorkHours = `${diffHours}h ${diffMinutes}m`;
    
    if (this.isCheckedIn) {
      setTimeout(() => this.calculateWorkHours(), WORK_HOURS_UPDATE_INTERVAL);
    }
  }

  // Utility methods
  private formatDateForComparison(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private formatTimeForDisplay(dateTimeString: string): string {
    return new Date(dateTimeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  }

  private formatWorkHours(workHours: WorkHours | string | null): string {
    if (!workHours) return DEFAULT_HOURS;
    
    if (typeof workHours === 'string' && workHours.includes(':')) {
      const [hours, minutes] = workHours.split(':');
      return `${hours}h ${minutes}m`;
    }
    
    if (typeof workHours === 'object') {
      const hours = workHours.hours || 0;
      const minutes = workHours.minutes || 0;
      return `${hours}h ${minutes}m`;
    }
    
    return workHours.toString();
  }

  private formatBreakHours(breakHours: BreakHours | Record<string, any>): string {
    if (!breakHours || Object.keys(breakHours).length === 0) return DEFAULT_BREAK_HOURS;
    
    if (typeof breakHours === 'object' && breakHours.minutes !== undefined) {
      const minutes = breakHours.minutes || 0;
      const seconds = breakHours.seconds || 0;
      const totalMinutes = minutes + Math.floor(seconds / 60);
      return `${totalMinutes}m`;
    }
    
    if (typeof breakHours === 'object' && breakHours.seconds !== undefined) {
      const totalMinutes = Math.floor(breakHours.seconds / 60);
      return `${totalMinutes}m`;
    }
    
    return DEFAULT_BREAK_HOURS;
  }

  private formatWorkHoursForCalendar(workHours: WorkHours | string | null): string {
    if (!workHours) return DEFAULT_CALENDAR_HOURS;
    
    if (typeof workHours === 'string') {
      return workHours;
    }
    
    if (typeof workHours === 'object') {
      const hours = workHours.hours || 0;
      const minutes = workHours.minutes || 0;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
    
    return DEFAULT_CALENDAR_HOURS;
  }

  private formatSessionWorkHours(workHoursString: string): string {
    const parts = workHoursString.split(':');
    if (parts.length >= 2) {
      const hours = parseInt(parts[0], 10) || 0;
      const minutes = parseInt(parts[1], 10) || 0;
      return `${hours}h ${minutes}m`;
    }
    return DEFAULT_HOURS;
  }

  private getSessionField(session: any, newField: string, legacyField: string): string | null {
    return session[newField] || session[legacyField] || null;
  }

  trackBySessionIndex(index: number, record: AttendanceTimeRecord): number {
    return record.sessionIndex ?? index;
  }
}