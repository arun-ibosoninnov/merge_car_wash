import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {

  constructor(private apiService: ApiService) { }

  getAppointments(params: any): Observable<any> {
    console.log('🌐 AppointmentService - API call with params:', params);
    return this.apiService.get('appointment', params);
  }

  createAppointment(payload: any): Observable<any> {
    return this.apiService.post('/appointment', payload);
  }

  updateAppointment(appointmentId: string, payload: any): Observable<any> {
    return this.apiService.put(`appointment/${appointmentId}`, payload);
  }

  // Get today's appointments count
  getTodaysAppointments(): Observable<any> {
    const today = new Date().toISOString().split('T')[0];
    return this.apiService.get('appointment', { date: today });
  }

  // Get completed appointments count
  getCompletedAppointments(): Observable<any> {
    return this.apiService.get('appointment', { status: 'completed' });
  }

  // Get pending appointments count
  getPendingAppointments(): Observable<any> {
    return this.apiService.get('appointment', { status: 'pending' });
  }

  // Get appointment statistics (today's, completed, pending counts)
  getAppointmentStats(): Observable<any> {
    return this.apiService.get('appointment/statistics');
  }

  // Cancel appointment
  cancelAppointment(appointmentId: string, payload: any): Observable<any> {
    return this.apiService.put(`/appointment/${appointmentId}`, payload);
  }

  // Get appointment by ID
  getAppointmentById(appointmentId: string): Observable<any> {
    return this.apiService.get(`appointment/${appointmentId}`);
  }
}
