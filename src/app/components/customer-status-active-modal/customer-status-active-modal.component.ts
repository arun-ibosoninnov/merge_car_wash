import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-customer-status-active-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './customer-status-active-modal.component.html',
  styleUrls: ['./customer-status-active-modal.component.scss']
})
export class CustomerStatusActiveModalComponent {
  @Input() isVisible: boolean = false;
  @Input() isLoading: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<void>();

  onClose(): void {
    this.close.emit();
  }

  onConfirm(): void {
    this.confirm.emit();
  }

  onBackdropClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
