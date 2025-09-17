import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { LoggerService } from './logger.service';
import { ApiResponse, UserData, TopSellingServiceResponse, RevenueByServiceTypeResponse, RevenueTrendResponse, DashboardCustomerStatisticsApiResponse, CustomerTrendApiResponse } from '../shared/types';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.baseUrl;

  constructor(
    private http: HttpClient,
    private logger: LoggerService
  ) { }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders();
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
          console.error('Invalid JSON in localStorage userData:', error);
          // Clear corrupted data
          localStorage.removeItem('userData');
        }
      }
    }
    return headers;
  }

  get<T = any>(endpoint: string, params: Record<string, any> = {}): Observable<ApiResponse<T>> {
    this.logger.logApiCall('GET', endpoint);
    return this.http.get<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, { 
      headers: this.getHeaders(),
      params: params 
    })
      .pipe(
        tap(response => this.logger.logApiCall('GET', endpoint, response.status ? 200 : 400))
      );
  }

  post<T = any>(endpoint: string, data: unknown): Observable<ApiResponse<T>> {
    this.logger.logApiCall('POST', endpoint);
    return this.http.post<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, data, { headers: this.getHeaders() })
      .pipe(
        tap(response => this.logger.logApiCall('POST', endpoint, response.status ? 200 : 400))
      );
  }

  put<T = any>(endpoint: string, data: unknown): Observable<ApiResponse<T>> {
    this.logger.logApiCall('PUT', endpoint);
    return this.http.put<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, data, { headers: this.getHeaders() })
      .pipe(
        tap(response => this.logger.logApiCall('PUT', endpoint, response.status ? 200 : 400))
      );
  }

  delete<T = any>(endpoint: string): Observable<ApiResponse<T>> {
    this.logger.logApiCall('DELETE', endpoint);
    return this.http.delete<ApiResponse<T>>(`${this.baseUrl}/${endpoint}`, { headers: this.getHeaders() })
      .pipe(
        tap(response => this.logger.logApiCall('DELETE', endpoint, response.status ? 200 : 400))
      );
  }

  resendEmail(data: { email: string }): Observable<ApiResponse<any>> {
    return this.post('user/resend-verification-email', data);
  }

  logout(): Observable<ApiResponse<any>> {
    return this.post('user/logout', {});
  }

  getProfile(): Observable<ApiResponse<any>> {
    return this.get('user/profile');
  }
  
  updateProfile(profileData: unknown): Observable<ApiResponse<any>> {
    return this.put('user/profile', profileData);
  }

  getServiceHistory(customerId: string): Observable<ApiResponse<any>> {
    return this.get(`order/customer/${customerId}`);
  }

  getAppointmentHistory(customerId: string): Observable<ApiResponse<any>> {
    return this.get(`appointment/customer/${customerId}`);
  }

  getRevenueStatistics(filterBy: string, locationId: string): Observable<ApiResponse<any>> {
    return this.get(`revenue/get-revenue-statistics?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getTopSellingServices(filterBy: string, locationId: string): Observable<ApiResponse<TopSellingServiceResponse>> {
    return this.get(`revenue/get-top-selling-services?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getRevenueByServiceType(filterBy: string, locationId: string): Observable<ApiResponse<RevenueByServiceTypeResponse>> {
    return this.get(`revenue/get-revenue-by-service-type?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getRevenueTrend(filterBy: string, locationId: string): Observable<ApiResponse<RevenueTrendResponse>> {
    return this.get(`revenue/get-revenue-trend?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getAverageRevenueTrend(filterBy: string, locationId: string): Observable<ApiResponse<any>> {
    return this.get(`revenue/get-average-revenue-trend?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getCustomerStatistics(filterBy: string, locationId: string): Observable<ApiResponse<DashboardCustomerStatisticsApiResponse>> {
    return this.get(`revenue/get-customer-statistics?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getCustomerVisitFrequency(filterBy: string, locationId: string): Observable<ApiResponse<any>> {
    return this.get(`revenue/get-customer-visit-frequency?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getCustomerTrend(filterBy: string, locationId: string): Observable<ApiResponse<CustomerTrendApiResponse>> {
    return this.get(`revenue/get-customer-trend?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getWashesByServiceType(filterBy: string, locationId: string): Observable<ApiResponse<any>> {
    return this.get(`revenue/get-washes-by-service-type?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getWashCountTrend(filterBy: string, locationId: string): Observable<ApiResponse<any>> {
    return this.get(`revenue/get-wash-count-trend?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getWashCount(filterBy: string, locationId: string): Observable<ApiResponse<any>> {
    return this.get(`revenue/get-wash-count?filter_by=${filterBy}&location_id=${locationId}`);
  }

  getEmployeesByLocation(locationId: string): Observable<ApiResponse<any>> {
    return this.get(`employee/location/${locationId}`);
  }

  checkAvailability(data: {
    location_id: string;
    employee_id: string;
    appointment_time: string;
    duration: string;
  }): Observable<ApiResponse<any>> {
    return this.post('appointment/check-availability', data);
  }
}
