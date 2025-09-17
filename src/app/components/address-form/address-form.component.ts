import { Component, EventEmitter, Output, Input, OnChanges, SimpleChanges, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { SelectModule } from 'primeng/select';
import { ProfileService } from '../../services/profile.service';
import { MessageService } from 'primeng/api';
import { usaZipCodeValidator } from '../../shared/validators/zipcode.validator';
import { cityStateValidator } from '../../shared/validators/location.validator';
import { Country, COUNTRIES } from '../../services/countries';
import { standardNameValidator } from '../../shared/validators/name.validator';

@Component({
  selector: 'app-address-form',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, SelectModule],
  templateUrl: './address-form.component.html',
  styleUrls: ['./address-form.component.scss'],
})
export class AddressFormComponent implements OnChanges, OnInit {
  @Input() locationDetails: any;
  @Input() startEditable = false;
  addressForm: FormGroup;
  isEditing: boolean = false;
  countries: Country[] = COUNTRIES;
  isFormModified: boolean = false;
  isSubmitting: boolean = false;
  @Output() cancelClicked = new EventEmitter<void>();
  
  // Store original form values for cancellation
  private originalFormData: any = {};

  constructor(private fb: FormBuilder, private profileService: ProfileService, private messageService: MessageService) {
    this.addressForm = this.fb.group({
      branch: [{ value: '', disabled: true }, [Validators.required, standardNameValidator()]],
      street_address: [{ value: '', disabled: true }, [Validators.required, standardNameValidator()]],
      city: [{ value: '', disabled: true }, [Validators.required, cityStateValidator()]],
      state: [{ value: '', disabled: true }, [Validators.required, cityStateValidator()]],
      country: [{ value: 'USA', disabled: true }, Validators.required],
      zip_code: [{ value: '', disabled: true }, [Validators.required, usaZipCodeValidator()]],
    });

    // Track form changes
    this.addressForm.valueChanges.subscribe(() => {
      if (this.isEditing) {
        this.checkIfFormModified();
      }
    });
  }

  ngOnInit(): void {
    if (this.startEditable) {
      this.onEdit();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['locationDetails'] && this.locationDetails) {
      const formData = {
        branch: this.locationDetails.branch,
        street_address: this.locationDetails.street_address,
        city: this.locationDetails.city,
        state: this.locationDetails.state,
        country: this.locationDetails.country,
        zip_code: this.locationDetails.zip_code,
      };
      
      this.addressForm.patchValue(formData);
      // Store the original data for potential restoration
      this.originalFormData = { ...formData };
    }
  }

  get branch() {
    return this.addressForm.get('branch');
  }

  get street_address() {
    return this.addressForm.get('street_address');
  }

  get city() {
    return this.addressForm.get('city');
  }

  get state() {
    return this.addressForm.get('state');
  }

  get country() {
    return this.addressForm.get('country');
  }

  get zip_code() {
    return this.addressForm.get('zip_code');
  }

  onSubmit() {
    if (this.addressForm.valid) {
      this.isSubmitting = true;
      const payload = {
        ...this.locationDetails,
        ...this.addressForm.value
      };
      delete payload.id;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.status;
      delete payload.user_id;
      delete payload.shop_id;
      delete payload.hours;


      this.profileService.updateLocationDetails(this.locationDetails.id, payload).subscribe({
        next: () => {
          this.isSubmitting = false;
          // Update original data after successful save
          this.originalFormData = { ...this.addressForm.value };
          this.isEditing = false;
          this.isFormModified = false;
          this.addressForm.disable();
          this.cancelClicked.emit();
          this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Location Address updated successfully' });
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error updating location details', error);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update location address. Please try again.' });
        }
      });
    } else {
      this.addressForm.markAllAsTouched();
    }
  }

  onEdit() {
    this.isEditing = true;
    // Store current form values as backup before enabling editing
    this.originalFormData = { ...this.addressForm.value };
    this.isFormModified = false; // Reset modification tracking
    this.addressForm.enable();
  }

  onCancel() {
    this.isEditing = false;
    this.isFormModified = false;
    // Restore original form data
    this.addressForm.patchValue(this.originalFormData);
    this.addressForm.disable();
    this.cancelClicked.emit();
  }

  private checkIfFormModified() {
    const currentFormData = this.addressForm.value;
    
    // Check if form data has changed
    const formDataChanged = JSON.stringify(currentFormData) !== JSON.stringify(this.originalFormData);
    
    this.isFormModified = formDataChanged;
  }
}
