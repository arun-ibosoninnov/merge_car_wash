import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Employee } from '../../models/employee.models';
import { EmployeeProfile } from '../../models/employee-profile.model';
import { EmployeeService } from '../../../services/employee.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-employee-profile-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './employee-profile-modal.component.html',
  styleUrls: ['./employee-profile-modal.component.scss']
})
export class EmployeeProfileModalComponent implements OnInit, OnDestroy {
  @Input() set isVisible(value: boolean) {
    this._isVisible = value;
    // Remove automatic loading to prevent brief loading state
    // if (value && this.employee) {
    //   this.loadEmployeeProfile();
    // }
  }
  get isVisible(): boolean {
    return this._isVisible;
  }
  @Input() set employee(value: Employee | null) {
    this._employee = value;
    // Remove automatic loading to prevent brief loading state
    // if (value && this.isVisible) {
    //   this.loadEmployeeProfile();
    // }
  }
  get employee(): Employee | null {
    return this._employee;
  }
  @Output() closeModal = new EventEmitter<void>();

  private _employee: Employee | null = null;
  private _isVisible: boolean = false;

  employeeProfile: EmployeeProfile | null = null;
  isLoading = false;
  errorMessage = '';
  private subscription?: Subscription;

  constructor(private employeeService: EmployeeService) {}

  ngOnInit(): void {
    // Component initialization
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onClose(): void {
    this.resetModalState();
    this.closeModal.emit();
  }

  private resetModalState(): void {
    this.employeeProfile = null;
    this.isLoading = false;
    this.errorMessage = '';
    if (this.subscription) {
      this.subscription.unsubscribe();
      this.subscription = undefined;
    }
  }

  onModalClick(event: Event): void {
    event.stopPropagation();
  }

  loadEmployeeProfile(): void {
    if (!this.employee?.id) {
      this.errorMessage = 'Employee ID not found';
      return;
    }

    // Don't reload if already loading
    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.employeeProfile = null;

    // Unsubscribe from previous request if any
    if (this.subscription) {
      this.subscription.unsubscribe();
    }

    this.subscription = this.employeeService.getEmployeeProfile(this.employee.id).subscribe({
      next: (response) => {
        this.isLoading = false;
        if (response.status && response.data) {
          this.employeeProfile = response.data;
        } else {
          this.errorMessage = response.message || 'Failed to load employee profile';
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error loading employee profile:', error);
        this.errorMessage = 'Failed to load employee profile. Please try again.';
      }
    });
  }

  getEmployeeInitials(firstName: string, lastName: string): string {
    const first = firstName.charAt(0).toUpperCase();
    const last = lastName.charAt(0).toUpperCase();
    return `${first}${last}`;
  }

  getEmployeeId(employee: Employee): string {
    if (employee?.id) {
      // Extract last 3 characters from the ID, or use the full ID if shorter
      const idSuffix = employee.id.length >= 3 ? employee.id.slice(-3) : employee.id;
      return `EMP#${idSuffix}`;
    }
    return 'EMP#000';
  }

  getEmployeeFullName(employee: Employee): string {
    if (employee?.first_name && employee?.last_name) {
      return `${employee.first_name} ${employee.last_name}`;
    }
    return 'Unknown Employee';
  }

  formatPhoneNumber(phoneNumber: string): string {
    if (phoneNumber.length === 10) {
      return `+1 (${phoneNumber.slice(0, 3)}) ${phoneNumber.slice(3, 6)} ${phoneNumber.slice(6)}`;
    }
    // Handle other formats or return as is
    return phoneNumber;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: '2-digit', 
      year: 'numeric' 
    });
  }

  getLocationDisplay(locationId: string): string {
    // For now, return a placeholder. In a real app, you'd map location IDs to names
    if (locationId) {
      return 'Main Branch'; // This should come from a location service
    }
    return 'Not specified';
  }
}
