import { Component, Input, OnChanges, OnDestroy, SimpleChanges, Output, EventEmitter } from '@angular/core';
import {
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { ProfileService } from '../../services/profile.service';
import { HttpClientModule } from '@angular/common/http';
import { MessageService } from 'primeng/api';
import { usaPhoneValidator } from '../../shared/validators/phone.validator';
import { strictEmailValidator } from '../../shared/validators/email.validator';
import { standardNameValidator } from '../../shared/validators/name.validator';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-profile-details',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, HttpClientModule],
  templateUrl: './profile-details.component.html',
  styleUrls: ['./profile-details.component.scss'],
  providers: [ApiService],
})
export class ProfileDetailsComponent implements OnChanges, OnDestroy {
  @Input() userProfile: any;
  @Output() cancelClicked = new EventEmitter<void>();
  profileForm: FormGroup;
  isEditing: boolean = false;
  profileImageUrl: string | null = null;
  selectedFile: File | null = null;
  uploadError: string | null = null;
  isImageUploading: boolean = false;
  private photoWasRemoved = false;
  isFormModified: boolean = false;
  isSubmitting: boolean = false;
  private subscriptions: Subscription = new Subscription();
  
  // Store original data for cancellation
  private originalFormData: any = {};
  private originalProfileImageUrl: string | null = null;

  constructor(private fb: FormBuilder, private apiService: ApiService, private profileService: ProfileService, private messageService: MessageService) {
    this.profileForm = this.fb.group({
      fullName: ['', [Validators.required, standardNameValidator()]],
      employeeId: [{ value: 'EMP#143', disabled: true }, Validators.required],
      email: ['', [Validators.required, strictEmailValidator()]],
      phoneNumber: [
        '',
        [
          Validators.required,
          usaPhoneValidator()
        ],
      ],
    });

    // Track form changes
    this.subscriptions.add(
      this.profileForm.valueChanges.subscribe(() => {
        if (this.isEditing) {
          this.checkIfFormModified();
        }
      })
    );

    // Subscribe to profile changes to update local data when profile is refreshed
    this.subscriptions.add(
      this.profileService.userProfile$.subscribe(updatedProfile => {
        if (updatedProfile && !this.isEditing) {
          // Only update if we're not currently editing to avoid overriding user changes
          this.updateLocalProfileData(updatedProfile);
        }
      })
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userProfile'] && changes['userProfile'].currentValue) {
      this.updateLocalProfileData(this.userProfile);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private updateLocalProfileData(profile: any): void {
    const formData = {
      fullName: profile.name,
      employeeId: profile.emp_id,
      email: profile.email,
      phoneNumber: profile.contact_number,
    };
    
    this.profileForm.patchValue(formData);
    
    if (profile.picture_url) {
      this.profileImageUrl = profile.picture_url;
    }
    
    // Store original data for cancellation
    this.originalFormData = { ...formData };
    this.originalProfileImageUrl = this.profileImageUrl;
  }

  onFileSelected(event: Event): void {
    const target = event.target as HTMLInputElement;
    const file: File | null = (target.files as FileList)[0];

    if (file) {
      this.uploadError = null;
      this.photoWasRemoved = false;
      this.isImageUploading = true;

      const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg' , 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        this.uploadError =
          'Unsupported file format. Please upload a JPG, PNG, or GIF image.';
        this.selectedFile = null;
        this.isImageUploading = false;
        target.value = '';
        return;
      }

      const maxSize = 20 * 1024 * 1024; // 20MB
      if (file.size > maxSize) {
        this.uploadError = 'File exceeds 20MB size limit.';
        this.selectedFile = null;
        this.isImageUploading = false;
        target.value = '';
        return;
      }

      this.selectedFile = file;

      const reader = new FileReader();
      reader.onload = () => {
        this.profileImageUrl = reader.result as string;
        this.isImageUploading = false;
        if (this.isEditing) {
          this.checkIfFormModified();
        }
      };
      reader.onerror = () => {
        this.uploadError = 'Error reading file. Please try again.';
        this.isImageUploading = false;
        this.selectedFile = null;
        target.value = '';
      };
      reader.readAsDataURL(file);
    }
  }

  removePhoto(): void {
    this.profileImageUrl = null;
    this.selectedFile = null;
    this.photoWasRemoved = true;
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if(fileInput) {
      fileInput.value = "";
    }
    if (this.isEditing) {
      this.checkIfFormModified();
    }
  }

  get initials(): string {
    const name = this.userProfile?.name;
    if (!name) return '';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }

  get fullName() {
    return this.profileForm.get('fullName');
  }

  get email() {
    return this.profileForm.get('email');
  }

  get phoneNumber() {
    return this.profileForm.get('phoneNumber');
  }

  onSubmit() {
    if (this.profileForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      
      const formData = new FormData();
      formData.append('name', this.profileForm.value.fullName);
      formData.append('email', this.profileForm.value.email);
      formData.append('contact_number', this.profileForm.value.phoneNumber);

      // Only send image data if there are actual image changes
      if (this.selectedFile) {
        formData.append('picture_url', this.selectedFile, this.selectedFile.name);
      } else if (this.photoWasRemoved) {
        formData.append('picture_url', '');
      }
      // If no image changes, don't send any image field to preserve existing image

      this.profileService.updateUserProfile(formData).subscribe({
        next: (response) => {
          console.log('Profile updated successfully', response);
          
          // Update original data after successful save
          this.originalFormData = { ...this.profileForm.value };
          this.originalProfileImageUrl = this.profileImageUrl;
          
          this.isEditing = false;
          this.isFormModified = false;
          this.selectedFile = null;
          this.uploadError = null;
          this.photoWasRemoved = false;
          this.isSubmitting = false;
          this.cancelClicked.emit();
          this.messageService.add({
            severity: 'success',
            summary: 'Profile updated successfully',
            detail: 'Your profile has been updated successfully',
          });
        },
        error: (error) => {
          console.error('Error updating profile', error);
          this.isSubmitting = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: error.error.message || 'An error occurred',
          });
        },
      });
    }
  }
  
  onEdit() {
    console.log('Edit clicked');
    // Store current form values and profile image as backup before enabling editing
    this.originalFormData = { ...this.profileForm.value };
    this.originalProfileImageUrl = this.profileImageUrl;
    this.isEditing = true;
    this.isFormModified = false; // Reset modification tracking
  }

  onCancel() {
    this.isEditing = false;
    this.isFormModified = false;
    // Restore original form data and profile image
    this.profileForm.patchValue(this.originalFormData);
    this.profileImageUrl = this.originalProfileImageUrl;
    this.selectedFile = null;
    this.uploadError = null;
    this.photoWasRemoved = false;
    // Clear file input
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if(fileInput) {
      fileInput.value = "";
    }
    this.cancelClicked.emit();
  }

  onPhoneKeyup() {
    // Trigger validation on keyup
    const phoneControl = this.profileForm.get('phoneNumber');
    if (phoneControl) {
      phoneControl.markAsTouched();
      phoneControl.updateValueAndValidity();
    }
  }

  private checkIfFormModified() {
    const currentFormData = this.profileForm.value;
    const currentImageUrl = this.profileImageUrl;
    
    // Check if form data has changed
    const formDataChanged = JSON.stringify(currentFormData) !== JSON.stringify(this.originalFormData);
    
    // Check if image has changed
    const imageChanged = currentImageUrl !== this.originalProfileImageUrl || this.selectedFile !== null || this.photoWasRemoved;
    
    this.isFormModified = formDataChanged || imageChanged;
  }
}
