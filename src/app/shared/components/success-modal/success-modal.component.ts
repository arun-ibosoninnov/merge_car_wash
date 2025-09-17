import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface SuccessModalData {
  title: string;
  description: string;
  buttonText?: string;
  showTimeInfo?: boolean;
  timeInfo?: string;
}

@Component({
  selector: 'app-success-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './success-modal.component.html',
  styleUrls: ['./success-modal.component.scss']
})
export class SuccessModalComponent {
  @Input() isVisible: boolean = false;
  @Input() data: SuccessModalData = {
    title: 'Success!',
    description: 'Operation completed successfully.',
    buttonText: 'Okay',
    showTimeInfo: false,
    timeInfo: ''
  };

  @Output() close = new EventEmitter<void>();

  onClose(): void {
    this.close.emit();
  }

  onOverlayClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
