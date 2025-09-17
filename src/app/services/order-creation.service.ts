import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoggerService } from './logger.service';

export interface CreateOrderPayload {
  customer_id: string;
  package_id: string;
  location_id: string;
  vehicle_id: string;
  wash_type: 'single_wash' | 'monthly_membership';
  voucher_code?: string;
  appointment_time: string;
  source: 'web' | 'mobile' | 'api';
}

export interface CreateOrderResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
    order: {
      id: string;
      order_id: string;
      customer_id: string;
      user_id: string;
      package_id: string;
      location_id: string;
      vehicle_id: string;
      wash_type: string;
      list_price: string;
      discount: string;
      voucher_code?: string;
      final_price: string;
      appointment_time: string;
      source: string;
      order_status: string;
      payment_status: string;
      stripe_payment_intent_id?: string;
      status: boolean;
      cancelled_by?: string;
      cancellation_reason?: string;
      cancelled_at?: string;
      created_at: string;
      updated_at: string;
    };
    client_secret?: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class OrderCreationService {
  private baseUrl = environment.baseUrl;

  constructor(
    private http: HttpClient,
    private logger: LoggerService
  ) { }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });
    
    if (typeof window !== 'undefined') {
      const userData = localStorage.getItem('userData');
      if (userData) {
        try {
          const parsedData = JSON.parse(userData);
          const token = parsedData?.token;
          if (token) {
            headers = headers.set('Authorization', `Bearer ${token}`);
          }
        } catch (error) {
          this.logger.error('Failed to parse user data from localStorage', error, 'OrderCreationService');
        }
      }
    }
    
    return headers;
  }

  /**
   * Create a new order
   */
  createOrder(payload: CreateOrderPayload): Observable<CreateOrderResponse> {
    const url = `${this.baseUrl}/order`;
    const headers = this.getHeaders();
    
    // Log the request details for debugging
    console.log('🔍 Order Creation Request:', {
      url,
      headers: headers.keys().map(key => `${key}: ${headers.get(key)}`),
      payload
    });
    
    this.logger.logApiCall('POST', url);
    
    // Make the real API call
    return this.http.post<CreateOrderResponse>(url, payload, { headers });
  }

  /**
   * Validate order payload before creation
   */
  validateOrderPayload(payload: CreateOrderPayload): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!payload.customer_id) {
      errors.push('Customer ID is required');
    }

    if (!payload.package_id) {
      errors.push('Package ID is required');
    }

    if (!payload.location_id) {
      errors.push('Location ID is required');
    }

    if (!payload.vehicle_id) {
      errors.push('Vehicle ID is required');
    }

    if (!payload.wash_type) {
      errors.push('Wash type is required');
    }

    if (!payload.appointment_time) {
      errors.push('Appointment time is required');
    }

    if (!payload.source) {
      errors.push('Source is required');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Format appointment time to ISO string
   */
  formatAppointmentTime(date: Date, time: string): string {
    const [hours, minutes] = time.split(':');
    const appointmentDate = new Date(date);
    appointmentDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0, 0);
    return appointmentDate.toISOString();
  }

  /**
   * Determine wash type from package option
   */
  getWashType(packageType: string): 'single_wash' | 'monthly_membership' {
    switch (packageType.toLowerCase()) {
      case 'single':
      case 'single_wash':
        return 'single_wash';
      case 'monthly':
      case 'monthly_membership':
      case 'family':
        return 'monthly_membership';
      default:
        return 'single_wash';
    }
  }
}
