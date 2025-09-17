import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { formatDateToISO } from '../shared/utils/date.util';
import { EmployeeProfileResponse } from '../employee/models/employee-profile.model';

export interface EmployeeData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  employeeId: string;
  role: string;
  location: string;
  startDate: string | Date;
  status: string;
  username: string;
  password: string;
  inviteLink: string;
  profilePhoto?: File;
}

export interface EmployeeApiResponse {
  status: boolean;
  status_code: number;
  message: string;
  data?: any;
}

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {
  constructor(private apiService: ApiService) {}

  createEmployee(employeeData: EmployeeData): Observable<any> {
    const formData = new FormData();
    
    // Format start_date to ISO 8601 format
    const startDate = formatDateToISO(employeeData.startDate);
    
    // Append all form data
    formData.append('first_name', employeeData.firstName);
    formData.append('last_name', employeeData.lastName);
    formData.append('email', employeeData.email);
    formData.append('username', employeeData.username);
    formData.append('phone_number', employeeData.phoneNumber);
    formData.append('designation', employeeData.role);
    formData.append('start_date', startDate);
    formData.append('location_id', employeeData.location);
    formData.append('password', employeeData.password);
    formData.append('link', employeeData.inviteLink);
    
    // Append profile photo if provided
    if (employeeData.profilePhoto) {
      formData.append('picture_url', employeeData.profilePhoto);
    }

    return this.apiService.post('employee', formData);
  }

  getEmployees(): Observable<any> {
    return this.apiService.get('employee');
  }

  getEmployeeById(employeeId: string): Observable<any> {
    return this.apiService.get(`employee/${employeeId}`);
  }

  getEmployeeProfile(employeeId: string): Observable<EmployeeProfileResponse> {
    return this.apiService.get(`employee/${employeeId}`);
  }

  updateEmployee(employeeId: string, employeeData: EmployeeData): Observable<any> {
    const formData = new FormData();
    
    // Format start_date to ISO 8601 format
    const startDate = formatDateToISO(employeeData.startDate);
    
    // Append all form data
    formData.append('first_name', employeeData.firstName);
    formData.append('last_name', employeeData.lastName);
    formData.append('email', employeeData.email);
    formData.append('username', employeeData.username);
    formData.append('phone_number', employeeData.phoneNumber);
    formData.append('designation', employeeData.role);
    formData.append('start_date', startDate);
    formData.append('location_id', employeeData.location);
    formData.append('password', employeeData.password);
    formData.append('link', employeeData.inviteLink);
    
    if (employeeData.profilePhoto) {
      formData.append('picture_url', employeeData.profilePhoto);
    }

    return this.apiService.put(`employee/${employeeId}`, formData);
  }

  deleteEmployee(employeeId: string): Observable<any> {
    return this.apiService.delete(`employee/${employeeId}`);
  }
}
