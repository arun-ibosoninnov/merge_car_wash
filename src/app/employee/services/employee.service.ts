import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { ApiResponse } from '../../shared/types';
import { ProfileService } from '../../services/profile.service';
import { 
  Employee, 
  EmployeeStats, 
  EmployeeResponse, 
  EmployeeApiResponse,
  StatusFilters,
  Shift,
  ShiftApiResponse,
  ShiftStats,
  CreateShiftRequest,
  CreateShiftResponse,
  ShiftSchedule,
  ShiftScheduleApiResponse,
  ShiftScheduleFilters
} from '../models/employee.models';

@Injectable({
  providedIn: 'root'
})
export class EmployeeService {

  constructor(private apiService: ApiService, private profileService: ProfileService) { }

  loadEmployees(page: number, limit: number, search?: string, filters?: { locations?: string[], status?: 'active' | 'inactive' | null }): Observable<EmployeeResponse> {
    let endpoint = `employee?page=${page}&limit=${limit}`;
    
    console.log('Employee service - filters received:', filters);
    
    if (search && search.trim()) {
      endpoint += `&search=${encodeURIComponent(search.trim())}`;
    }

    // Add status filter
    if (filters?.status) {
      endpoint += `&emp_status=${filters.status === 'active'}`;
    }

    // Add location filter (branch)
    if (filters?.locations && filters.locations.length > 0) {
      // Map location IDs to branch names
      const currentLocations = (this.profileService.locations$ as any).source?.value || [];
      const firstLocationId = filters.locations[0];
      const selectedLocation = currentLocations.find((loc: any) => loc.id === firstLocationId);
      
      if (selectedLocation && selectedLocation.branch) {
        console.log('Adding location filter - locationId:', firstLocationId, 'branchName:', selectedLocation.branch);
        endpoint += `&branch=${encodeURIComponent(selectedLocation.branch)}`;
      } else {
        console.warn('Could not find location branch name for ID:', firstLocationId);
        // Fallback to using the location ID if branch name not found
        endpoint += `&branch=${encodeURIComponent(firstLocationId)}`;
      }
    }
    
    console.log('Final API endpoint:', endpoint);

    return this.apiService.get<EmployeeApiResponse>(endpoint).pipe(
      map((response: any) => {
        console.log('Raw API response:', response);
        try {
          if (response.status && response.data) {
            const result = {
              employees: response.data.data || [],
              totalItems: response.data.pagination?.total || 0,
              currentPage: response.data.pagination?.page || 1,
              totalPages: response.data.pagination?.totalPages || 1
            };
            console.log('Processed employee response:', result);
            return result;
          } else {
            console.error('API response error:', response);
            throw new Error(response.message || 'Failed to load employees');
          }
        } catch (error) {
          console.error('Error processing employee response:', error);
          throw new Error('Failed to process employee data');
        }
      })
    );
  }

  calculateEmployeeStats(employees: Employee[]): EmployeeStats[] {
    const totalEmployees = employees.length;
    const activeEmployees = employees.filter(emp => emp.emp_status).length;
    const inactiveEmployees = employees.filter(emp => !emp.emp_status).length;
    
    // Calculate average rating (placeholder - would come from actual rating data)
    const averageRating = 4.7; // This would be calculated from actual rating data

    return [
      {
        title: 'Total Employees',
        value: totalEmployees,
        icon: '/assets/images/doc.png',
        color: 'green'
      },
      {
        title: 'Active',
        value: activeEmployees,
        icon: '/assets/images/doc.png',
        color: 'blue'
      },
      {
        title: 'On Leave',
        value: inactiveEmployees,
        icon: '/assets/images/doc.png',
        color: 'purple'
      },
      {
        title: 'Average Rating',
        value: `${averageRating}/5`,
        icon: '/assets/images/doc.png',
        color: 'orange'
      }
    ];
  }

  filterEmployeesBySearch(employees: Employee[], searchTerm: string): Employee[] {
    if (!searchTerm || !searchTerm.trim()) {
      return employees;
    }

    const term = searchTerm.toLowerCase().trim();
    return employees.filter(employee => 
      employee.first_name.toLowerCase().includes(term) ||
      employee.last_name.toLowerCase().includes(term) ||
      employee.email.toLowerCase().includes(term) ||
      employee.designation.toLowerCase().includes(term) ||
      employee.phone_number.includes(term) ||
      (employee.branch && employee.branch.toLowerCase().includes(term))
    );
  }

  filterEmployeesByStatus(employees: Employee[], statusFilters: StatusFilters): Employee[] {
    const hasActiveFilter = statusFilters.active;
    const hasInactiveFilter = statusFilters.inactive;

    if (!hasActiveFilter && !hasInactiveFilter) {
      return employees;
    }

    return employees.filter(employee => {
      if (hasActiveFilter && hasInactiveFilter) {
        return true; // Show all if both filters are selected
      } else if (hasActiveFilter) {
        return employee.emp_status;
      } else if (hasInactiveFilter) {
        return !employee.emp_status;
      }
      return false;
    });
  }

  loadShifts(): Observable<Shift[]> {
    return this.apiService.get<Shift[]>('employee/shift').pipe(
      map((response: any) => {
        console.log('Raw shifts API response:', response);
        try {
          if (response.status && response.data) {
            console.log('Processed shifts response:', response.data);
            return response.data;
          } else {
            console.error('Shifts API response error:', response);
            throw new Error(response.message || 'Failed to load shifts');
          }
        } catch (error) {
          console.error('Error processing shifts response:', error);
          throw new Error('Failed to process shifts data');
        }
      })
    );
  }

  calculateShiftStats(shifts: Shift[]): ShiftStats[] {
    const totalShifts = shifts.length;
    const activeShifts = shifts.filter(shift => shift.status).length;
    const inactiveShifts = shifts.filter(shift => !shift.status).length;
    
    // Calculate average working hours (placeholder)
    const averageWorkingHours = '8.5';

    return [
      {
        title: 'Total Shifts',
        value: totalShifts,
        icon: '/assets/images/doc.png',
        color: 'green'
      },
      {
        title: 'Active',
        value: activeShifts,
        icon: '/assets/images/doc.png',
        color: 'blue'
      },
      {
        title: 'Inactive',
        value: inactiveShifts,
        icon: '/assets/images/doc.png',
        color: 'purple'
      },
      {
        title: 'Avg. Working Hours',
        value: `${averageWorkingHours}h`,
        icon: '/assets/images/doc.png',
        color: 'orange'
      }
    ];
  }

  filterShiftsBySearch(shifts: Shift[], searchTerm: string): Shift[] {
    if (!searchTerm || !searchTerm.trim()) {
      return shifts;
    }

    const term = searchTerm.toLowerCase().trim();
    return shifts.filter(shift => 
      shift.shift_name.toLowerCase().includes(term) ||
      shift.working_days.toLowerCase().includes(term) ||
      shift.off_days.toLowerCase().includes(term)
    );
  }

  filterShiftsByStatus(shifts: Shift[], statusFilters: StatusFilters): Shift[] {
    const hasActiveFilter = statusFilters.active;
    const hasInactiveFilter = statusFilters.inactive;

    if (!hasActiveFilter && !hasInactiveFilter) {
      return shifts;
    }

    return shifts.filter(shift => {
      if (hasActiveFilter && hasInactiveFilter) {
        return true; // Show all if both filters are selected
      } else if (hasActiveFilter) {
        return shift.status;
      } else if (hasInactiveFilter) {
        return !shift.status;
      }
      return false;
    });
  }

  createShift(shiftData: CreateShiftRequest): Observable<CreateShiftResponse> {
    return this.apiService.post<CreateShiftResponse>('employee/shift', shiftData).pipe(
      map((response: any) => {
        console.log('Raw create shift API response:', response);
        try {
          if (response.status && response.data) {
            console.log('Processed create shift response:', response);
            return response;
          } else {
            console.error('Create shift API response error:', response);
            throw new Error(response.message || 'Failed to create shift');
          }
        } catch (error) {
          console.error('Error processing create shift response:', error);
          throw new Error('Failed to process shift creation');
        }
      })
    );
  }

  getPaginationInfo(currentPage: number, itemsPerPage: number, totalItems: number): string {
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = Math.min(currentPage * itemsPerPage, totalItems);
    return `Items ${start} - ${end} of ${totalItems}`;
  }

  getEmployeeInitials(firstName: string, lastName: string): string {
    const first = firstName.charAt(0).toUpperCase();
    const last = lastName.charAt(0).toUpperCase();
    return `${first}${last}`;
  }

  formatPhoneNumber(phoneNumber: string): string {
    // Basic phone number formatting
    if (phoneNumber.length === 10) {
      return `+1 (${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3, 6)} ${phoneNumber.slice(6)}`;
    }
    return phoneNumber;
  }

  getEmployeeFullName(employee: Employee): string {
    return `${employee.first_name} ${employee.last_name}`;
  }

  getEmployeeId(employee: Employee): string {
    // Generate employee ID based on user_id or create a custom format
    return `EMP#${employee.user_id.slice(-3)}`;
  }

  deleteEmployee(employeeId: string): Observable<any> {
    return this.apiService.delete(`employee/${employeeId}`);
  }

  loadShiftSchedules(filters?: ShiftScheduleFilters): Observable<ShiftSchedule[]> {
    let endpoint = 'employee/schedule';
    
    if (filters?.search && filters.search.trim()) {
      endpoint += `?search=${encodeURIComponent(filters.search.trim())}`;
    }

    return this.apiService.get<ShiftScheduleApiResponse>(endpoint).pipe(
      map((response: any) => {
        console.log('Raw shift schedules API response:', response);
        try {
          if (response.status && response.data) {
            console.log('Processed shift schedules response:', response.data);
            return response.data;
          } else {
            console.error('Shift schedules API response error:', response);
            throw new Error(response.message || 'Failed to load shift schedules');
          }
        } catch (error) {
          console.error('Error processing shift schedules response:', error);
          throw new Error('Failed to process shift schedules data');
        }
      })
    );
  }
}
