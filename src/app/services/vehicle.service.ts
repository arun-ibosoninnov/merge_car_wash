import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResponse, UserData, VehicleData, FamilyPlanVehicle } from '../shared/types';
import { LoggerService } from './logger.service';
import { tap } from 'rxjs/operators';

export interface VehicleRequestPayload {
  license_plate: string;
  state: string;
}

export interface CreateVehiclePayload {
  license_plate: string;
  state: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  customer_id: string;
}

export interface UpdateVehiclePayload {
  license_plate: string;
  state: string;
  vin: string;
  make: string;
  model: string;
  year: number;
}

@Injectable({
  providedIn: 'root'
})
export class VehicleService {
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
          const parsedData: UserData = JSON.parse(userData);
          if (parsedData.token) {
            headers = headers.set('Authorization', `Bearer ${parsedData.token}`);
          }
        } catch (error) {
          this.logger.error('Failed to parse user data from localStorage', error, 'VehicleService');
        }
      }
    }
    return headers;
  }

  /**
   * Fetch vehicle data using license plate and state
   * This is a GET request with path parameters
   */
  getVehicleData(payload: VehicleRequestPayload): Observable<ApiResponse<VehicleData>> {
    this.logger.logApiCall('GET', 'vehicle/get-vehicle-data');
    
    const url = `${this.baseUrl}/vehicle/get-vehicle-data/${payload.state}/${payload.license_plate}`;
    
    return this.http.get<ApiResponse<VehicleData>>(url, {
      headers: this.getHeaders()
    })
      .pipe(
        tap(response => this.logger.logApiCall('GET', 'vehicle/get-vehicle-data', response.status ? 200 : 400))
      );
  }

  /**
   * Create a new vehicle
   * This is a POST request to /vehicle endpoint
   */
  createVehicle(payload: CreateVehiclePayload): Observable<ApiResponse<any>> {
    this.logger.logApiCall('POST', 'vehicle');
    
    const url = `${this.baseUrl}/vehicle`;
    
    return this.http.post<ApiResponse<any>>(url, payload, {
      headers: this.getHeaders()
    })
      .pipe(
        tap(response => this.logger.logApiCall('POST', 'vehicle', response.status ? 200 : 400))
      );
  }

  /**
   * Get family plan vehicles for a customer
   * GET /vehicle/get-family-plan-vehicles/{customer_id}
   */
  getFamilyPlanVehicles(customerId: string): Observable<ApiResponse<FamilyPlanVehicle[]>> {
    this.logger.logApiCall('GET', `vehicle/get-family-plan-vehicles/${customerId}`);

    const url = `${this.baseUrl}/vehicle/get-family-plan-vehicles/${customerId}`;

    return this.http.get<ApiResponse<FamilyPlanVehicle[]>>(url, {
      headers: this.getHeaders()
    }).pipe(
      tap(response => this.logger.logApiCall('GET', `vehicle/get-family-plan-vehicles/${customerId}`, response.status ? 200 : 400))
    );
  }

  /**
   * Get vehicles list by customer ID
   * This is a GET request to /vehicle/list/{customer_id} endpoint
   */
  getVehiclesByCustomerId(customerId: string): Observable<ApiResponse<any[]>> {
    this.logger.logApiCall('GET', `vehicle/list/${customerId}`);
    
    const url = `${this.baseUrl}/vehicle/list/${customerId}`;
    
    return this.http.get<ApiResponse<any[]>>(url, {
      headers: this.getHeaders()
    })
      .pipe(
        tap(response => this.logger.logApiCall('GET', `vehicle/list/${customerId}`, response.status ? 200 : 400))
      );
  }

  /**
   * Update a vehicle by ID
   * This is a PUT request to /vehicle/{vehicle_id} endpoint
   */
  updateVehicle(vehicleId: string, payload: UpdateVehiclePayload): Observable<ApiResponse<any>> {
    this.logger.logApiCall('PUT', `vehicle/${vehicleId}`);
    
    const url = `${this.baseUrl}/vehicle/${vehicleId}`;
    
    return this.http.put<ApiResponse<any>>(url, payload, {
      headers: this.getHeaders()
    })
      .pipe(
        tap(response => this.logger.logApiCall('PUT', `vehicle/${vehicleId}`, response.status ? 200 : 400))
      );
  }

  /**
   * Delete a vehicle by ID
   * This is a DELETE request to /vehicle/{vehicle_id} endpoint
   */
  deleteVehicle(vehicleId: string): Observable<ApiResponse<any>> {
    this.logger.logApiCall('DELETE', `vehicle/${vehicleId}`);
    
    const url = `${this.baseUrl}/vehicle/${vehicleId}`;
    
    return this.http.delete<ApiResponse<any>>(url, {
      headers: this.getHeaders()
    })
      .pipe(
        tap(response => this.logger.logApiCall('DELETE', `vehicle/${vehicleId}`, response.status ? 200 : 400))
      );
  }
}
