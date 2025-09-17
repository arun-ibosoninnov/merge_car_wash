import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-break-settings-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './break-settings-modal.component.html',
  styleUrls: ['./break-settings-modal.component.scss']
})
export class BreakSettingsModalComponent implements OnInit {
  @Input() isOpen = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() saveSettings = new EventEmitter<any>();

  breakForm!: FormGroup;
  isSubmitting = false;
  enableBreakPolicy = false;

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    this.initializeForm();
  }

  initializeForm() {
    this.breakForm = this.fb.group({
      breakDuration: ['30', [Validators.required, Validators.min(1), Validators.max(480)]],
      workHoursThreshold: ['12', [Validators.required, Validators.min(1), Validators.max(24)]],
      notificationTime: ['30', [Validators.required, Validators.min(1), Validators.max(120)]],
      emailNotifications: [false]
    });
  }

  onToggleBreakPolicy() {
    this.enableBreakPolicy = !this.enableBreakPolicy;
    
    // Enable/disable form fields based on toggle
    if (this.enableBreakPolicy) {
      this.breakForm.get('breakDuration')?.enable();
      this.breakForm.get('workHoursThreshold')?.enable();
      this.breakForm.get('notificationTime')?.enable();
      this.breakForm.get('emailNotifications')?.enable();
    } else {
      this.breakForm.get('breakDuration')?.disable();
      this.breakForm.get('workHoursThreshold')?.disable();
      this.breakForm.get('notificationTime')?.disable();
      this.breakForm.get('emailNotifications')?.disable();
    }
  }

  toggleEmailNotifications() {
    const currentValue = this.breakForm.get('emailNotifications')?.value;
    this.breakForm.get('emailNotifications')?.setValue(!currentValue);
  }

  onClose() {
    if (!this.isSubmitting) {
      this.closeModal.emit();
    }
  }

  onCancel() {
    this.onClose();
  }

  onSave() {
    if (this.breakForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      const formData = {
        enableBreakPolicy: this.enableBreakPolicy,
        ...this.breakForm.value
      };
      this.saveSettings.emit(formData);
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.breakForm.controls).forEach(key => {
        this.breakForm.get(key)?.markAsTouched();
      });
    }
  }

  // Called from parent component to reset form state
  resetSubmittingState() {
    this.isSubmitting = false;
  }

  getFieldError(fieldName: string): string {
    const field = this.breakForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldDisplayName(fieldName)} is required`;
      if (field.errors['min']) return `${this.getFieldDisplayName(fieldName)} must be at least ${field.errors['min'].min}`;
      if (field.errors['max']) return `${this.getFieldDisplayName(fieldName)} must be at most ${field.errors['max'].max}`;
    }
    return '';
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      'breakDuration': 'Break Duration',
      'workHoursThreshold': 'Work Hours Threshold',
      'notificationTime': 'Notification Time'
    };
    return displayNames[fieldName] || fieldName;
  }
}
