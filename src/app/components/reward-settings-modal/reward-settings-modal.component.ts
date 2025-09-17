import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-reward-settings-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './reward-settings-modal.component.html',
  styleUrls: ['./reward-settings-modal.component.scss']
})
export class RewardSettingsModalComponent implements OnInit {
  @Input() isOpen = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() saveSettings = new EventEmitter<any>();

  rewardForm!: FormGroup;
  isSubmitting = false;

  constructor(private fb: FormBuilder) {}

  ngOnInit() {
    this.initializeForm();
  }

  initializeForm() {
    this.rewardForm = this.fb.group({
      membershipRewardAmount: ['5', [Validators.required, Validators.min(1), Validators.max(1000)]],
      numberOfWashesThreshold: ['30', [Validators.required, Validators.min(1), Validators.max(1000)]],
      washRewardAmount: ['15', [Validators.required, Validators.min(1), Validators.max(1000)]]
    });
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
    if (this.rewardForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      this.saveSettings.emit(this.rewardForm.value);
    } else {
      // Mark all fields as touched to show validation errors
      Object.keys(this.rewardForm.controls).forEach(key => {
        this.rewardForm.get(key)?.markAsTouched();
      });
    }
  }

  // Called from parent component to reset form state
  resetSubmittingState() {
    this.isSubmitting = false;
  }

  getFieldError(fieldName: string): string {
    const field = this.rewardForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${this.getFieldDisplayName(fieldName)} is required`;
      if (field.errors['min']) return `${this.getFieldDisplayName(fieldName)} must be at least ${field.errors['min'].min}`;
      if (field.errors['max']) return `${this.getFieldDisplayName(fieldName)} must be at most ${field.errors['max'].max}`;
    }
    return '';
  }

  incrementValue(fieldName: string) {
    const field = this.rewardForm.get(fieldName);
    if (field) {
      const currentValue = field.value || 0;
      field.setValue(currentValue + 1);
    }
  }

  decrementValue(fieldName: string) {
    const field = this.rewardForm.get(fieldName);
    if (field) {
      const currentValue = field.value || 0;
      if (currentValue > 1) {
        field.setValue(currentValue - 1);
      }
    }
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      'membershipRewardAmount': 'Membership Reward Amount',
      'numberOfWashesThreshold': 'Number of Washes Threshold',
      'washRewardAmount': 'Wash Reward Amount'
    };
    return displayNames[fieldName] || fieldName;
  }
}
