import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { tap, catchError, throwError, map } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse, CustomerStatisticsApiResponse } from '../shared/types';

export interface CustomerData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  licensePlate: string;
  customerType: string;
  locationId?: string;
}

export interface CustomerApiPayload {
  first_name: string;
  last_name: string;
  email: string;
  contact: string;
  type: string;
  license_plate: string;
  customer_status: string;
  force_create: boolean;
  location_id?: string;
}

export interface CustomerListParams {
  page?: number;
  limit?: number;
  type?: string;
  customer_status?: string;
  start_date?: string;
  end_date?: string;
  search?: string;
  sort_by?: string;
  sort_order?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerService {

  constructor(private apiService: ApiService) { }

  createCustomer(customerData: CustomerData, forceCreate: boolean = false): Observable<any> {
    console.log('🔍 CustomerService - Input customerData:', customerData);
    
    // Transform the form data to match the API payload format
    const apiPayload: CustomerApiPayload = {
      first_name: customerData.firstName,
      last_name: customerData.lastName,
      email: customerData.email,
      contact: customerData.phone,
      type: customerData.customerType.toLowerCase(),
      license_plate: customerData.licensePlate,
      customer_status: 'active',
      force_create: forceCreate
    };

    // Add location_id if provided
    if (customerData.locationId) {
      apiPayload.location_id = customerData.locationId;
    }

    console.log('🔍 CustomerService - API payload:', apiPayload);
    console.log('🔍 CustomerService - last_name field:', apiPayload.last_name);
    console.log('🔍 CustomerService - last_name length:', apiPayload.last_name.length);

    return this.apiService.post('customer', apiPayload).pipe(
      tap((response: any) => {
        console.log('Customer created successfully:', response);
      }),
      catchError(error => {
        console.error('Error creating customer:', error);
        return throwError(() => error);
      })
    );
  }

  getCustomers(params?: CustomerListParams): Observable<any> {
    let queryParams = '';
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          searchParams.append(key, value.toString());
        }
      });
      queryParams = searchParams.toString() ? `?${searchParams.toString()}` : '';
    }
    return this.apiService.get(`customer/list${queryParams}`);
  }

  getCustomer(customerId: string): Observable<any> {
    return this.apiService.get(`customer/view/${customerId}`);
  }

  updateCustomer(customerId: string, customerData: any): Observable<any> {
    return this.apiService.put(`customer/${customerId}`, customerData).pipe(
      tap((response: any) => {
        console.log('Customer updated successfully:', response);
      }),
      catchError(error => {
        console.error('Error updating customer:', error);
        return throwError(() => error);
      })
    );
  }

  updateCustomerStatus(customerId: string, status: string): Observable<any> {
    // Create the payload according to the API specification
    const payload = {
      customer_status: status
    };
    
    return this.apiService.put(`customer/${customerId}`, payload).pipe(
      tap((response: any) => {
        console.log('Customer status updated successfully:', response);
      }),
      catchError(error => {
        console.error('Error updating customer status:', error);
        return throwError(() => error);
      })
    );
  }

  deleteCustomer(customerId: string): Observable<any> {
    return this.apiService.delete(`customer/delete/${customerId}`);
  }

  getCustomerProfile(customerId: string): Observable<any> {
    return this.apiService.get(`customer/profile/${customerId}`);
  }

  getCustomerStatistics(): Observable<any> {
    return this.apiService.get('customer/statistics').pipe(
      tap((response: any) => {
        console.log('Customer statistics fetched successfully:', response);
      }),
      catchError(error => {
        console.error('Error fetching customer statistics:', error);
        return throwError(() => error);
      })
    );
  }
} 