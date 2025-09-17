import { Component, EventEmitter, Input, Output, OnInit, OnChanges, SimpleChanges, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { DropdownModule } from 'primeng/dropdown';
import { Subscription } from 'rxjs';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';
import { standardNameValidator } from '../../shared/validators/name.validator';
import { usaLicensePlateValidator } from '../../shared/validators/license-plate.validator';
import { LocationService } from '../../services/location.service';
import { LocationOption } from '../../shared/types';

@Component({
  selector: 'app-add-customer-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule],
  templateUrl: './add-customer-modal.component.html',
  styleUrls: ['./add-customer-modal.component.scss']
})
export class AddCustomerModalComponent implements OnInit, OnChanges, OnDestroy {
  @Input() isOpen = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() customerCreated = new EventEmitter<any>();

  customerForm!: FormGroup;
  customerTypes = ['Regular', 'Fleet'];
  customerTypeOptions = [
    { label: 'Regular', value: 'Regular' },
    { label: 'Fleet', value: 'Fleet' }
  ];
  locationOptions: LocationOption[] = [];
  isSubmitting = false;
  isLoadingLocations = false;
  duplicateCustomerError: string | null = null;
  private locationSubscription?: Subscription;

  constructor(
    private fb: FormBuilder,
    private messageService: MessageService,
    private locationService: LocationService
  ) {}

  ngOnInit() {
    this.initializeForm();
    this.loadLocations();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] && this.customerForm) {
      // Clear form when modal opens or closes
      this.clearForm();
    }
  }

  initializeForm() {
    this.customerForm = this.fb.group({
      firstName: ['', [Validators.required, standardNameValidator()]],
      lastName: ['', [Validators.required, standardNameValidator()]],
      phone: ['', [Validators.required, usaPhoneValidator()]],
      email: ['', [Validators.required, strictEmailValidator()]],
      licensePlate: ['', [Validators.required, usaLicensePlateValidator()]],
      customerType: ['', [Validators.required]],
   
    });
  }

  clearForm() {
    if (this.customerForm) {
      this.customerForm.reset();
      // Clear all validation states
      Object.keys(this.customerForm.controls).forEach(key => {
        this.customerForm.get(key)?.markAsUntouched();
        this.customerForm.get(key)?.markAsPristine();
      });
      // Reset submitting state and clear duplicate error
      this.isSubmitting = false;
      this.duplicateCustomerError = null;
    }
  }

  onClose() {
    if (!this.isSubmitting) {
      this.closeModal.emit();
    }
  }

  onClear() {
    if (!this.isSubmitting) {
      this.clearForm();
    }
  }

  onSubmit() {
    if (this.customerForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.customerCreated.emit(this.customerForm.value);
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.customerForm.controls).forEach(key => {
        this.customerForm.get(key)?.markAsTouched();
      });
      
      if (this.customerForm.invalid) {
        this.messageService.add({ 
          severity: 'error', 
          summary: 'Validation Error', 
          detail: 'Please fill in all required fields correctly',
          life: 3000 
        });
      }
    }
  }

  // Called from parent component to reset form state
  resetSubmittingState() {
    this.isSubmitting = false;
  }

  // Called from parent component to set duplicate customer error
  setDuplicateCustomerError(errorMessage: string) {
    this.duplicateCustomerError = errorMessage;
    this.isSubmitting = false;
  }

  // Called from parent component to clear duplicate customer error
  clearDuplicateCustomerError() {
    this.duplicateCustomerError = null;
  }

  getFieldError(fieldName: string): string {
    const field = this.customerForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldDisplayName(fieldName)} is required`;
      if (field.errors['email']) return 'Invalid email address.';
      if (field.errors['usaPhone']) return field.errors['usaPhone'].message;
      if (field.errors['usaLicensePlate']) return field.errors['usaLicensePlate'].message;
    }
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      'firstName': 'First Name',
      'lastName': 'Last Name',
      'phone': 'Phone',
      'email': 'Email',
      'licensePlate': 'License Plate',
      'customerType': 'Customer Type',
      
    };
    return displayNames[fieldName] || fieldName;
  }
  /**
   * Load locations from the API
   */
  private loadLocations(): void {
    this.isLoadingLocations = true;
    
    // Subscribe to locations from the service
    this.locationSubscription = this.locationService.locations$.subscribe({
      next: (locations) => {
        this.locationOptions = this.locationService.getLocationOptions();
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
    if (this.locationService.getCurrentLocations().length === 0) {
      this.locationService.loadLocations();
    }
  }

  /**
   * Clean up subscriptions
   */
  ngOnDestroy(): void {
    if (this.locationSubscription) {
      this.locationSubscription.unsubscribe();
    }
  }

  onPhoneKeyup(){
    const phoneControl = this.customerForm.get('phone');
    if (phoneControl) {
      phoneControl.markAsTouched();
      phoneControl.updateValueAndValidity();
    }
  }
} 