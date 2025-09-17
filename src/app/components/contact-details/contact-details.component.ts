import { Component, EventEmitter, Output, Input, OnChanges, SimpleChanges, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../../services/profile.service';
import { MessageService } from 'primeng/api';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';

@Component({
  selector: 'app-contact-details',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './contact-details.component.html',
  styleUrls: ['./contact-details.component.scss'],
})
export class ContactDetailsComponent implements OnChanges, OnInit {
  @Input() locationDetails: any;
  public contactForm: FormGroup;
  isEditing: boolean = false;
  isFormModified: boolean = false;
  isSubmitting: boolean = false;
  @Output() cancelClicked = new EventEmitter<void>();
  @Output() formInteracted = new EventEmitter<void>();
  @Input() startEditable = false;
  
  // Store original form values for cancellation
  private originalFormData: any = {};

  constructor(private fb: FormBuilder, private profileService: ProfileService, private messageService: MessageService) {
    this.contactForm = this.fb.group({
      email: [{ value: '', disabled: true }, [Validators.required, strictEmailValidator()]],
      contact: [
        { value: '', disabled: true },
        [
          Validators.required,
          usaPhoneValidator()
        ],
      ],
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['locationDetails'] && this.locationDetails) {
      const formData = {
        email: this.locationDetails.email,
        contact: this.locationDetails.contact,
      };
      
      this.contactForm.patchValue(formData);
      // Store the original data for potential restoration
      this.originalFormData = { ...formData };
    }
  }

  ngOnInit(): void {
    if (this.startEditable) {
      this.onEdit();
    }
    this.contactForm.valueChanges.subscribe(() => {
      this.formInteracted.emit();
      if (this.isEditing) {
        this.checkIfFormModified();
      }
    });
  }
  get email() {
    return this.contactForm.get('email');
  }

  get phone() {
    return this.contactForm.get('contact');
  }

  onSubmit() {
    if (this.contactForm.valid) {
      this.isSubmitting = true;
      const payload = {
        ...this.locationDetails,
        ...this.contactForm.value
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
          this.originalFormData = { ...this.contactForm.value };
          this.isEditing = false;
          this.isFormModified = false;
          this.contactForm.disable();
          this.cancelClicked.emit();
          this.messageService.add({ severity: 'success', summary: 'Success', detail: ' Contact updated successfully' });
        },
        error: (error) => {
          this.isSubmitting = false;
          console.error('Error updating location details', error);
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update contact details. Please try again.' });
        }
      });
    } else {
      this.contactForm.markAllAsTouched();
    }
  }

  onEdit() {
    this.isEditing = true;
    // Store current form values as backup before enabling editing
    this.originalFormData = { ...this.contactForm.value };
    this.isFormModified = false; // Reset modification tracking
    this.contactForm.enable();
  }

  onCancel() {
    this.isEditing = false;
    this.isFormModified = false;
    // Restore original form data
    this.contactForm.patchValue(this.originalFormData);
    this.contactForm.disable();
    this.cancelClicked.emit();
  }

  private checkIfFormModified() {
    const currentFormData = this.contactForm.value;
    
    // Check if form data has changed
    const formDataChanged = JSON.stringify(currentFormData) !== JSON.stringify(this.originalFormData);
    
    this.isFormModified = formDataChanged;
  }
}
