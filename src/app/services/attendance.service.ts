import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, catchError, throwError } from 'rxjs';

import { ApiService } from './api.service';
import { ApiResponse } from '../shared/types';

// Type definitions
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type WorkStatus = 'checked_in' | 'checked_out' | 'on_break';
export type AttendanceAction = 'checkin' | 'checkout' | 'break_start' | 'break_end';

export interface WorkHours {
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}

export interface BreakHours {
  hours?: number;
  minutes?: number;
  seconds: number;
}

export interface AttendanceSessionData {
  session_id: string;
  // New API structure (period attendance)
  check_in?: string;
  check_out?: string | null;
  work_hours?: string;
  // Legacy API structure (today's attendance)
  session_check_in?: string;
  session_check_out?: string | null;
  session_work_hours?: string;
  // Additional fields from today's attendance API
  session_check_in_local?: string;
  session_check_out_local?: string | null;
}

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  shift_id?: string | null;
  check_in: string | null;
  check_out: string | null;
  // Additional fields from today's attendance API
  check_in_local?: string;
  check_out_local?: string;
  work_hours: WorkHours | string | null;
  status: AttendanceStatus;
  created_at?: string;
  updated_at?: string;
  work_status: WorkStatus;
  break_hours: BreakHours | Record<string, any>;
  break_start?: string | null;
  break_end?: string | null;
  sessions?: AttendanceSessionData[];
}

export interface AttendanceSession {
  id: string;
  attendance_id: string;
  employee_id: string;
  check_in: string | null;
  check_out: string | null;
  session_date: string;
  created_at: string;
  updated_at: string;
  work_hours: Record<string, any>;
}

export interface AttendanceResponse {
  attendance: AttendanceRecord;
  session: AttendanceSession;
}

export interface ClockInRequest {
  action: AttendanceAction;
}

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {
  private readonly currentAttendanceSubject = new BehaviorSubject<AttendanceRecord | null>(null);
  public readonly currentAttendance$ = this.currentAttendanceSubject.asObservable();

  private readonly isCheckedInSubject = new BehaviorSubject<boolean>(false);
  public readonly isCheckedIn$ = this.isCheckedInSubject.asObservable();

  constructor(private readonly apiService: ApiService) {}

  // Clock in/out operations
  clockIn(): Observable<ApiResponse<AttendanceResponse>> {
    return this.performAttendanceAction('checkin');
  }

  clockOut(): Observable<ApiResponse<AttendanceResponse>> {
    return this.performAttendanceAction('checkout');
  }

  startBreak(): Observable<ApiResponse<AttendanceResponse>> {
    return this.performAttendanceAction('break_start');
  }

  endBreak(): Observable<ApiResponse<AttendanceResponse>> {
    return this.performAttendanceAction('break_end');
  }

  // Data retrieval methods
  getCurrentAttendance(): AttendanceRecord | null {
    return this.currentAttendanceSubject.value;
  }

  isCurrentlyCheckedIn(): boolean {
    return this.isCheckedInSubject.value;
  }

  getCurrentAttendanceStatus(): Observable<ApiResponse<AttendanceRecord[]>> {
    return this.apiService.get<AttendanceRecord[]>('attendant/attendance').pipe(
      tap((response) => {
        if (response.status && response.data && response.data.length > 0) {
          const latestAttendance = response.data[0];
          this.updateLocalState(latestAttendance);
        }
      }),
      catchError(error => {
        console.error('Error fetching current attendance status:', error);
        return throwError(() => error);
      })
    );
  }

  getTodaysAttendance(): Observable<ApiResponse<AttendanceRecord>> {
    const today = new Date().toISOString().split('T')[0];
    return this.apiService.get<AttendanceRecord>(`attendant/attendance/today?date=${today}`);
  }

  getAttendanceHistory(startDate: string, endDate: string): Observable<ApiResponse<AttendanceRecord[]>> {
    return this.apiService.get<AttendanceRecord[]>(
      `attendant/attendance/history?start_date=${startDate}&end_date=${endDate}`
    );
  }

  getAttendanceForPeriod(startDate: string, endDate: string): Observable<ApiResponse<AttendanceRecord[]>> {
    return this.apiService.get<AttendanceRecord[]>(
      `attendant/attendanceForAPeriod?start_date=${startDate}&end_date=${endDate}`
    ).pipe(
      catchError(error => {
        console.error('Error fetching attendance for period:', error);
        return throwError(() => error);
      })
    );
  }

  // State management methods
  updateAttendanceStatus(attendance: AttendanceRecord): void {
    this.updateLocalState(attendance);
  }

  clearAttendanceData(): void {
    this.currentAttendanceSubject.next(null);
    this.isCheckedInSubject.next(false);
  }

  // Private helper methods
  private performAttendanceAction(action: AttendanceAction): Observable<ApiResponse<AttendanceResponse>> {
    const payload: ClockInRequest = { action };
    
    return this.apiService.post<AttendanceResponse>('attendant/attendance', payload).pipe(
      tap((response) => {
        if (response.status && response.data) {
          this.updateLocalState(response.data.attendance);
          
          // Update check-in status based on action
          if (action === 'checkin') {
            this.isCheckedInSubject.next(true);
          } else if (action === 'checkout') {
            this.isCheckedInSubject.next(false);
          }
        }
      }),
      catchError(error => {
        console.error(`Error performing ${action}:`, error);
        return throwError(() => error);
      })
    );
  }

  private updateLocalState(attendance: AttendanceRecord): void {
    this.currentAttendanceSubject.next(attendance);
    this.isCheckedInSubject.next(attendance.work_status === 'checked_in');
  }
}