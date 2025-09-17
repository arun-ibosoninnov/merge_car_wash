import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CancellationRequest {
  cancelled_by: string;
  cancellation_reason: string;
}

export interface CancellationResponse {
  status: boolean;
  status_code: number;
  message: string;
  data: {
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
    voucher_code: string;
    final_price: string;
    appointment_time: string;
    source: string;
    order_status: string;
    payment_status: string;
    stripe_payment_intent_id: string;
    status: boolean;
    cancelled_by: string;
    cancellation_reason: string;
    cancelled_at: string;
    created_at: string;
    updated_at: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class CancellationService {
  private baseUrl = 'https://api.dev.carwash.iboson.io/api';

  constructor(private http: HttpClient) {}

  cancelOrder(orderId: string, reason: string): Observable<CancellationResponse> {
    const url = `${this.baseUrl}/order/cancel/${orderId}`;
    
    const requestBody: CancellationRequest = {
      cancelled_by: 'admin',
      cancellation_reason: reason
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Ijk2N2VjYmQ2LTI5OWYtNDJlZS1iM2YzLWNkOTk2Mjc3MTNjNyIsImVtYWlsIjoiYXJ1bkBpYm9zb25pbm5vdi5jb20iLCJpYXQiOjE3NTYxODU2MjAsImV4cCI6MTc1NjI3MjAyMH0.IatIV1d2GdxJ9tOPlL3h_loJoN9g_vl3FBbEiwvqFE4'
    });

    return this.http.put<CancellationResponse>(url, requestBody, { headers });
  }
}
