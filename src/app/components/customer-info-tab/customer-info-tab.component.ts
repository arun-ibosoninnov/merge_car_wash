import { Component, OnInit, OnChanges, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { Customer } from '../customer-table/customer-table.component';
import { CustomerService } from '../../services/customer.service';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';
import { standardNameValidator } from '../../shared/validators/name.validator';

@Component({
  selector: 'app-customer-info-tab',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    ReactiveFormsModule, 
    InputTextModule, 
    DropdownModule, 
    ButtonModule
  ],
  templateUrl: './customer-info-tab.component.html',
  styleUrls: ['./customer-info-tab.component.scss']
})
export class CustomerInfoTabComponent implements OnInit, OnChanges {
  @Input() customer: Customer | null = null;
  @Output() customerUpdated = new EventEmitter<void>();

  customerForm!: FormGroup;
  originalCustomerData: any = null;
  hasFormChanged = false;
  isSaving = false;

  customerTypes = [
    { label: 'Regular', value: 'regular' },
    { label: 'Fleet', value: 'fleet' },

  ];

  constructor(
    private fb: FormBuilder,
    private customerService: CustomerService,
    private messageService: MessageService
  ) { }

  ngOnInit(): void {
    this.initForm();
  }

  ngOnChanges(): void {
    if (this.customerForm && this.customer) {
      this.populateForm();
    }
  }

  private initForm(): void {
    this.customerForm = this.fb.group({
      firstName: ['', [Validators.required, standardNameValidator()]],
      lastName: ['', [Validators.required, standardNameValidator()]],
      phone: ['', [Validators.required, usaPhoneValidator()]],
      email: ['', [Validators.required, strictEmailValidator()]],
      customerType: ['', [Validators.required]]
    });

    // Listen for form changes
    this.customerForm.valueChanges.subscribe(() => {
      this.checkFormChanges();
    });

    if (this.customer) {
      this.populateForm();
    }
  }

  private populateForm(): void {
    if (!this.customer) return;

    // Use the actual first_name and last_name fields if available, fallback to parsing name
    let firstName = '';
    let lastName = '';
    
    if (this.customer.first_name) {
      firstName = this.customer.first_name;
      lastName = this.customer.last_name || '';
    } else if (this.customer.name) {
      // Fallback to parsing name for backward compatibility
      const nameParts = this.customer.name.split(' ');
      firstName = nameParts[0] || '';
      lastName = nameParts.slice(1).join(' ') || '';
    }

    const formData = {
      firstName: firstName,
      lastName: lastName,
      phone: this.customer.contact || '',
      email: this.customer.email || '',
      customerType: this.customer.type || ''
    };

    this.customerForm.patchValue(formData);
    
    // Store original data for comparison and reset functionality
    this.originalCustomerData = { ...formData };
    this.hasFormChanged = false;
  }

  onSave(): void {
    if (!this.customerForm.valid) {
      this.markFormGroupTouched();
      return;
    }

    if (!this.customer?.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Customer ID is required to save changes'
      });
      return;
    }

    this.isSaving = true;
    const formValue = this.customerForm.value;

    // Prepare payload matching the API format
    const payload = {
      first_name: formValue.firstName,
      last_name: formValue.lastName || null,
      email: formValue.email,
      contact: formValue.phone,
      type: formValue.customerType,
      license_plate: this.customer.license_plate || '',
      customer_status: this.customer.customer_status || 'active'
    };

    this.customerService.updateCustomer(this.customer.id, payload).subscribe({
      next: (response) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Customer records updated!',
          detail: `${formValue.firstName} ${formValue.lastName}`.trim() + ' as been updated successfully.'
        });
        
        // Update original data to reflect saved state
        this.originalCustomerData = { ...formValue };
        this.hasFormChanged = false;
        this.isSaving = false;
        
        // Emit event to notify parent component that customer was updated
        this.customerUpdated.emit();
      },
      error: (error) => {
        console.error('Error updating customer:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: error.error?.message || 'Failed to update customer information'
        });
        this.isSaving = false;
      }
    });
  }

  onCancel(): void {
    if (this.originalCustomerData) {
      this.customerForm.patchValue(this.originalCustomerData);
      this.hasFormChanged = false;
      
      // Reset form validation state
      this.customerForm.markAsUntouched();
      this.customerForm.markAsPristine();
      Object.keys(this.customerForm.controls).forEach(key => {
        this.customerForm.get(key)?.setErrors(null);
      });
    }
  }

  private checkFormChanges(): void {
    if (!this.originalCustomerData) {
      this.hasFormChanged = false;
      return;
    }

    const currentValues = this.customerForm.value;
    this.hasFormChanged = JSON.stringify(currentValues) !== JSON.stringify(this.originalCustomerData);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.customerForm.controls).forEach(key => {
      const control = this.customerForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.customerForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.customerForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldDisplayName(fieldName)} is required`;
      if (field.errors['email']) return 'Invalid email address.';
      if (field.errors['usaPhone']) return field.errors['usaPhone'].message;
      if (field.errors['standardName']) return field.errors['standardName'].message;
      if (field.errors['strictEmail']) return field.errors['strictEmail'].message;
    }
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      'firstName': 'First Name',
      'lastName': 'Last Name',
      'phone': 'Phone',
      'email': 'Email',
      'customerType': 'Customer Type'
    };
    return displayNames[fieldName] || fieldName;
  }

  onPhoneKeyup(): void {
    const phoneControl = this.customerForm.get('phone');
    if (phoneControl) {
      phoneControl.markAsTouched();
      phoneControl.updateValueAndValidity();
    }
  }
} 