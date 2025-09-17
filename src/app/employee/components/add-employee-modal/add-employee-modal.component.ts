import { Component, EventEmitter, Input, Output, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { MessageService } from 'primeng/api';
import { PrimeIcons } from 'primeng/api';
import { Subscription } from 'rxjs';
import { usaPhoneValidator } from '../../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../../shared/validators/email.validator';
import { standardNameValidator } from '../../../shared/validators/name.validator';
import { LocationService } from '../../../services/location.service';
import { EmployeeService, EmployeeData } from '../../../services/employee.service';
import { LocationOption } from '../../../shared/types';
import { formatDateToISO } from '../../../shared/utils/date.util';

export interface AddEmployeeFormData {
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

@Component({
  selector: 'app-add-employee-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule, CalendarModule],
  templateUrl: './add-employee-modal.component.html',
  styleUrls: ['./add-employee-modal.component.scss']
})
export class AddEmployeeModalComponent implements OnInit, OnDestroy {
  @Input() isVisible: boolean = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() saveEmployee = new EventEmitter<AddEmployeeFormData>();

  employeeForm!: FormGroup;
  profilePhotoFile: File | null = null;
  profilePhotoPreview: string | null = null;
  isSubmitting = false;
  apiErrorMessage = '';

  // Location data from API
  locations: LocationOption[] = [];
  isLoadingLocations = false;
  private locationSubscription?: Subscription;

  statuses = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ];

  constructor(
    private fb: FormBuilder,
    private messageService: MessageService,
    private locationService: LocationService,
    private employeeService: EmployeeService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadLocations();
  }

  ngOnDestroy(): void {
    if (this.locationSubscription) {
      this.locationSubscription.unsubscribe();
    }
  }

  initializeForm() {
    this.employeeForm = this.fb.group({
      firstName: ['', [Validators.required, standardNameValidator()]],
      lastName: ['', [Validators.required, standardNameValidator()]],
      email: ['', [Validators.required, strictEmailValidator()]],
      phoneNumber: ['', [Validators.required, usaPhoneValidator()]],
      employeeId: ['EMP#143', []],
      role: ['', [Validators.required]],
      location: ['', [Validators.required]],
      startDate: ['', [Validators.required]],
      status: ['', [Validators.required]],
      username: ['', [Validators.required, strictEmailValidator()]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      inviteLink: ['https://www.way.com/carwashlogin-me', []]
    });
  }

  /**
   * Load locations from the API
   */
  private loadLocations(): void {
    this.isLoadingLocations = true;
    
    // Subscribe to locations from the service
    this.locationSubscription = this.locationService.locations$.subscribe({
      next: (locations) => {
        this.locations = this.locationService.getLocationOptions();
        this.isLoadingLocations = false;
      },
      error: (error) => {
        console.error('Error loading locations:', error);
        this.isLoadingLocations = false;
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load locations. Please try again.',
          life: 3000
        });
      }
    });

    // Load locations if not already loaded
    if (!this.locationService.hasLocations()) {
      this.locationService.loadLocations();
    }
  }

  onClose(): void {
    if (!this.isSubmitting) {
      this.closeModal.emit();
    }
  }

  onSave(): void {
    if (this.employeeForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.apiErrorMessage = ''; // Clear previous error messages
      
      // Format the date to ISO 8601 format
      const formValue = this.employeeForm.value;
      const startDate = formatDateToISO(formValue.startDate);
      
      const employeeData: EmployeeData = {
        ...formValue,
        startDate: startDate,
        profilePhoto: this.profilePhotoFile || undefined
      };

      this.employeeService.createEmployee(employeeData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          if (response.status) {
            // Success - emit the event and let parent handle the success message
            this.saveEmployee.emit(employeeData);
            this.resetForm();
            this.closeModal.emit();
          } else {
            // API returned error
            this.apiErrorMessage = response.message || 'Failed to create employee. Please try again.';
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: this.apiErrorMessage,
              life: 5000
            });
          }
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error creating employee:', error);
          
          // Handle specific error cases
          if (error.status === 409) {
            this.apiErrorMessage = error.error?.message || 'Employee with this email already exists';
          } else if (error.status === 400) {
            this.apiErrorMessage = error.error?.message || 'Invalid data provided';
          } else if (error.status === 401) {
            this.apiErrorMessage = 'Unauthorized. Please login again.';
          } else if (error.status === 500) {
            this.apiErrorMessage = 'Server error. Please try again later.';
          } else {
            this.apiErrorMessage = 'Failed to create employee. Please try again.';
          }
          
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: this.apiErrorMessage,
            life: 5000
          });
        }
      });
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.employeeForm.controls).forEach(key => {
        this.employeeForm.get(key)?.markAsTouched();
      });
      
      if (this.employeeForm.invalid) {
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Validation Error', 
          detail: 'Please fill in all required fields correctly',
          life: 3000 
        });
      }
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.profilePhotoFile = file;
      this.createImagePreview(file);
    }
  }

  private createImagePreview(file: File): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.profilePhotoPreview = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  getFieldError(fieldName: string): string {
    const field = this.employeeForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldDisplayName(fieldName)} is required`;
      if (field.errors['email']) return 'Invalid email address.';
      if (field.errors['usaPhone']) return field.errors['usaPhone'].message;
      if (field.errors['standardName']) return field.errors['standardName'].message;
      if (field.errors['minlength']) return `${this.getFieldDisplayName(fieldName)} must be at least ${field.errors['minlength'].requiredLength} characters`;
    }
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      'firstName': 'First Name',
      'lastName': 'Last Name',
      'email': 'Email',
      'phoneNumber': 'Phone Number',
      'role': 'Role/Designation',
      'location': 'Location',
      'startDate': 'Start Date',
      'status': 'Status',
      'username': 'User Name',
      'password': 'Password'
    };
    return displayNames[fieldName] || fieldName;
  }

  onPhoneKeyup() {
    const phoneControl = this.employeeForm.get('phoneNumber');
    if (phoneControl) {
      phoneControl.markAsTouched();
      phoneControl.updateValueAndValidity();
    }
  }

  copyInviteLink() {
    const inviteLink = this.employeeForm.get('inviteLink')?.value;
    if (inviteLink) {
      navigator.clipboard.writeText(inviteLink).then(() => {
        this.messageService.add({
          severity: 'success',
          summary: 'Copied',
          detail: 'Invite link copied to clipboard',
          life: 2000
        });
      });
    }
  }

  resetForm(): void {
    this.employeeForm.reset({
      employeeId: 'EMP#143',
      inviteLink: 'https://www.way.com/carwashlogin-me'
    });
    this.profilePhotoFile = null;
    this.profilePhotoPreview = null;
    this.isSubmitting = false;
    this.apiErrorMessage = '';
  }

  // Called from parent component to reset form state
  resetSubmittingState() {
    this.isSubmitting = false;
  }

  /**
   * Refresh locations from API
   */
  refreshLocations(): void {
    this.locationService.refreshLocations();
  }
}
