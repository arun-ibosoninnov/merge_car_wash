

import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../../services/profile.service';
import { MessageService } from 'primeng/api';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';
import { standardNameValidator } from '../../shared/validators/name.validator';

@Component({
  selector: 'app-business-profile',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule],
  templateUrl: './business-profile.component.html',
  styleUrls: ['./business-profile.component.scss'],
})
export class BusinessProfileComponent implements OnInit {
  profileForm: FormGroup;
  isEditing: boolean = false;
  private initialFormValue: any;
  logoUrl: string | null = null;
  selectedFile: File | null = null;
  uploadError: string | null = null;
  isImageUploading: boolean = false;
  initials: string = '';
  private shopId: string = '';
  isFormModified: boolean = false;
  isSubmitting: boolean = false;
  @Output() cancelClicked = new EventEmitter<void>();
  
  // Store original data for cancellation
  private originalFormData: any = {};
  private originalLogoUrl: string | null = null;

  constructor(
    private fb: FormBuilder,
    private profileService: ProfileService,
    private messageService: MessageService
  ) {
    this.profileForm = this.fb.group({
      businessName: ['', [Validators.required, standardNameValidator()]],
      email: ['', [Validators.required, strictEmailValidator()]],
      phoneNumber: ['', [Validators.required, usaPhoneValidator()]],
    });
    this.initialFormValue = this.profileForm.value;

    // Track form changes
    this.profileForm.valueChanges.subscribe(() => {
      if (this.isEditing) {
        this.checkIfFormModified();
      }
    });
  }

  ngOnInit(): void {
    this.profileService.getBusinessProfile().subscribe((response) => {
      if (response.status) {
        const { name, email, contact, logo, id } = response.data;
        this.shopId = id;
        const formData = {
          businessName: name,
          email: email,
          phoneNumber: contact,
        };
        
        this.profileForm.patchValue(formData);
        this.logoUrl = logo;
        this.initialFormValue = this.profileForm.value;
        
        // Store original data for cancellation
        this.originalFormData = { ...formData };
        this.originalLogoUrl = logo;
        
        this.calculateInitials();
      }
    });

    this.businessName?.valueChanges.subscribe(() => {
      this.calculateInitials();
    });
  }

  get businessName() {
    return this.profileForm.get('businessName');
  }

  get email() {
    return this.profileForm.get('email');
  }

  get phoneNumber() {
    return this.profileForm.get('phoneNumber');
  }

  private calculateInitials(): void {
    const businessName = this.businessName?.value;
    if (businessName) {
      const words = businessName.trim().split(/\s+/);
      this.initials = words
        .map((word: string) => word[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    } else {
      this.initials = '';
    }
  }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.uploadError = null;
      this.isImageUploading = true;

      if (file.size > 20 * 1024 * 1024) {
        this.uploadError = 'File exceeds 20MB size limit.';
        this.isImageUploading = false;
        return;
      }

      const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        this.uploadError = 'Unsupported file format. Please upload a JPG, PNG, or GIF image.';
        this.isImageUploading = false;
        event.target.value = '';
        return;
      }

      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.logoUrl = e.target.result;
        this.isImageUploading = false;
        if (this.isEditing) {
          this.checkIfFormModified();
        }
      };
      reader.onerror = () => {
        this.uploadError = 'Error reading file. Please try again.';
        this.isImageUploading = false;
        this.selectedFile = null;
        event.target.value = '';
      };
      reader.readAsDataURL(file);
    }
  }

  removePhoto(): void {
    this.logoUrl = null;
    this.selectedFile = null;
    if (this.isEditing) {
      this.checkIfFormModified();
    }
  }

  onSubmit() {
    if (this.profileForm.valid && this.shopId) {
      this.isSubmitting = true;
      const formData = new FormData();
      formData.append('name', this.profileForm.get('businessName')?.value);
      formData.append('email', this.profileForm.get('email')?.value);
      formData.append('contact', this.profileForm.get('phoneNumber')?.value);
      if (this.selectedFile) {
        formData.append('logo', this.selectedFile, this.selectedFile.name);
      } else if (this.logoUrl === null) {
        formData.append('logo', '');
      }

      this.profileService.updateBusinessProfile(this.shopId, formData).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          if (response.status) {
            const { name, email, contact, logo } = response.data;
            const updatedFormData = {
              businessName: name,
              email: email,
              phoneNumber: contact,
            };
            
            this.profileForm.patchValue(updatedFormData);
            this.logoUrl = logo;
            this.initialFormValue = this.profileForm.value;
            
            // Update original data after successful save
            this.originalFormData = { ...updatedFormData };
            this.originalLogoUrl = logo;
            
            this.isEditing = false;
            this.isFormModified = false;
            this.selectedFile = null;
            this.uploadError = null;
            this.calculateInitials();
            this.cancelClicked.emit();
            // this.messageService.add({ severity: 'success', summary: 'Success', detail: 'Profile updated successfully', life: 3000 });
          } else {
            // Handle error
            this.messageService.add({ severity: 'error', summary: 'Error', detail: response.message });
          }
        },
        error: (error) => {
          this.isSubmitting = false;
          this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Failed to update profile. Please try again.' });
        }
      });
    }
  }

  onEdit() {
    // Store current form values and logo as backup before enabling editing
    this.originalFormData = { ...this.profileForm.value };
    this.originalLogoUrl = this.logoUrl;
    this.isEditing = true;
    this.isFormModified = false; // Reset modification tracking
  }

  onCancel() {
    // Restore original form data and logo
    this.profileForm.patchValue(this.originalFormData);
    this.logoUrl = this.originalLogoUrl;
    this.isEditing = false;
    this.isFormModified = false;
    this.selectedFile = null;
    this.uploadError = null;
    this.calculateInitials();
    this.cancelClicked.emit();
  }

  private checkIfFormModified() {
    const currentFormData = this.profileForm.value;
    const currentLogoUrl = this.logoUrl;
    
    // Check if form data has changed
    const formDataChanged = JSON.stringify(currentFormData) !== JSON.stringify(this.originalFormData);
    
    // Check if logo has changed
    const logoChanged = currentLogoUrl !== this.originalLogoUrl || this.selectedFile !== null;
    
    this.isFormModified = formDataChanged || logoChanged;
  }
}