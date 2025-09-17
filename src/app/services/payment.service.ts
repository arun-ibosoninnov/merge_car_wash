import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CreatePaymentIntentRequest {
  amount: number;
  currency: string;
  customerId?: string;
  metadata?: {
    packageId?: string;
    packageName?: string;
    customerName?: string;
    customerEmail?: string;
  };
}

export interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  amount: number;
  currency: string;
  status: string;
}

export interface PaymentTransactionHistory {
  id: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
  paymentMethod: string;
  description?: string;
  payment_date: string;
  package_name?: string;
  voucher_code?: string;
  discount?: string;
  payment_intent_id: string;
  payment_status: string;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = environment.baseUrl;

  constructor(private http: HttpClient) {}

  /**
   * Create a payment intent on the backend
   */
  createPaymentIntent(request: CreatePaymentIntentRequest): Observable<PaymentIntentResponse> {
    // TODO: Replace with actual API call when backend is ready
    // For now, return a mock response that will work with Stripe Elements
    console.log('Creating payment intent with request:', request);
    
    // Create a mock payment intent response that will work with Stripe Elements
    const mockResponse: PaymentIntentResponse = {
      clientSecret: 'pi_test_mock_secret_' + Date.now() + '_secret_' + Math.random().toString(36).substr(2, 9),
      paymentIntentId: 'pi_test_mock_' + Date.now(),
      amount: request.amount,
      currency: request.currency,
      status: 'requires_payment_method'
    };
    
    // Simulate API delay
    return new Observable(observer => {
      setTimeout(() => {
        console.log('Mock payment intent created:', mockResponse);
        observer.next(mockResponse);
        observer.complete();
      }, 500);
    });
    
    // Uncomment this when backend is ready:
    // return this.http.post<PaymentIntentResponse>(`${this.apiUrl}/payments/create-intent`, request);
  }

  /**
   * Confirm a payment intent
   */
  confirmPaymentIntent(paymentIntentId: string, paymentMethodId: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/payments/confirm`, {
      paymentIntentId,
      paymentMethodId
    });
  }

  /**
   * Get payment intent status
   */
  getPaymentIntentStatus(paymentIntentId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/payments/intent/${paymentIntentId}`);
  }

  /**
   * Get transaction history for an order
   */
  getTransactionHistory(orderId: string): Observable<PaymentTransactionHistory[]> {
    return this.http.get<PaymentTransactionHistory[]>(`${this.apiUrl}/payments/transactions/${orderId}`);
  }
}


