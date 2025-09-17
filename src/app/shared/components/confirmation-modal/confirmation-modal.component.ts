import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ConfirmationModalData {
  title: string;
  description: string;
  cancelText?: string;
  confirmText?: string;
  imageSrc?: string;
  imageAlt?: string;
  showTimeInfo?: boolean;
  timeInfo?: string;
}

@Component({
  selector: 'app-confirmation-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirmation-modal.component.html',
  styleUrls: ['./confirmation-modal.component.scss']
})
export class ConfirmationModalComponent {
  @Input() isVisible: boolean = false;
  @Input() data: ConfirmationModalData = {
    title: 'Confirm Action',
    description: 'Are you sure you want to proceed?',
    cancelText: 'Cancel',
    confirmText: 'Confirm',
    imageSrc: 'assets/empty_screen.png',
    imageAlt: 'Confirmation illustration',
    showTimeInfo: false,
    timeInfo: ''
  };

  @Output() cancel = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();

  onCancel(): void {
    this.cancel.emit();
  }

  onConfirm(): void {
    this.confirm.emit();
  }

  onOverlayClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onCancel();
    }
  }
}
