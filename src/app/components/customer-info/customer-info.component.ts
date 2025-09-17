import { Component, Output, EventEmitter, OnInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { CustomerService, CustomerData } from '../../services/customer.service';
import { MessageService } from 'primeng/api';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';
import { standardNameValidator } from '../../shared/validators/name.validator';

interface CustomerFormData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
}

@Component({
  selector: 'app-customer-info',
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './customer-info.component.html',
  styleUrl: './customer-info.component.scss'
})
export class CustomerInfoComponent implements OnInit, OnChanges {
  @Output() formValidityChange = new EventEmitter<boolean>();
  @Output() formDataChange = new EventEmitter<CustomerFormData>();
  @Output() customerCreated = new EventEmitter<any>();
  @Output() processingStateChange = new EventEmitter<boolean>();
  @Input() initialData: CustomerFormData = {
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: ''
  };

  
  customerForm!: FormGroup;
  isCreatingCustomer: boolean = false;

  constructor(
    private fb: FormBuilder,
    private customerService: CustomerService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    this.customerForm = this.fb.group({
      firstName: [this.initialData.firstName, [Validators.required, standardNameValidator()]],
      lastName: [this.initialData.lastName, [Validators.required, standardNameValidator()]],
      phoneNumber: [this.initialData.phoneNumber, [Validators.required, usaPhoneValidator()]],
      email: [this.initialData.email, [Validators.required, strictEmailValidator()]]
    });

    // Emit form validity changes
    this.customerForm.statusChanges.subscribe(() => {
      this.formValidityChange.emit(this.customerForm.valid);
    });

    // Emit form data changes
    this.customerForm.valueChanges.subscribe((value) => {
      this.formDataChange.emit(value);
    });

    // Emit initial validity and data
    this.formValidityChange.emit(this.customerForm.valid);
    this.formDataChange.emit(this.customerForm.value);
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialData'] && this.customerForm) {
      // Update form values when initialData changes
      this.customerForm.patchValue(this.initialData, { emitEvent: false });
    }
  }

  getFieldError(fieldName: string): string {
    const field = this.customerForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldLabel(fieldName)} is required`;
      if (field.errors['strictEmail']) return field.errors['strictEmail'].message;
      if (field.errors['usaPhone']) return field.errors['usaPhone'].message;
      if (field.errors['standardName']) return field.errors['standardName'].message;
    }
    return '';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      firstName: 'First Name',
      lastName: 'Last Name',
      phoneNumber: 'Phone Number',
      email: 'Email'
    };
    return labels[fieldName] || fieldName;
  }

  createCustomer(): void {
    if (this.customerForm.valid && !this.isCreatingCustomer) {
      this.isCreatingCustomer = true;
      this.processingStateChange.emit(true);
      
      const formData = this.customerForm.value;
      
      // Map form data to CustomerData interface
      const customerData: CustomerData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phoneNumber,
        email: formData.email,
        customerType: 'regular', // Default customer type
        licensePlate: '' // Will be added in vehicle step
      };

      this.customerService.createCustomer(customerData, false).subscribe({
        next: (response) => {
          this.isCreatingCustomer = false;
          this.processingStateChange.emit(false);
         
          this.customerCreated.emit(response);
        },
        error: (error) => {
          this.isCreatingCustomer = false;
          this.processingStateChange.emit(false);
         
          
          // Handle duplicate customer error - extract customer info from error response
          if (error.status === 409 || error.error?.message?.includes('already exists')) {
       
            
            // Try to extract customer data from error response
            let existingCustomer = null;
          
            
            if (existingCustomer) {
              
              this.customerCreated.emit(error.error);
            } else {
              
              // Fallback - create a mock customer object with the form data
              this.customerCreated.emit(error.error);
            }
          } else {
          
          }
        }
      });
    }
  }

  onFieldKeyup(fieldName: string) {
    const fieldControl = this.customerForm.get(fieldName);
    if (fieldControl) {
      fieldControl.markAsTouched();
      fieldControl.updateValueAndValidity();
    }
  }
}
