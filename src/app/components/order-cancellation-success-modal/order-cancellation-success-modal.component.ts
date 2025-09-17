import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-order-cancellation-success-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './order-cancellation-success-modal.component.html',
  styleUrls: ['./order-cancellation-success-modal.component.scss']
})
export class OrderCancellationSuccessModalComponent {
  @Input() isOpen: boolean = false;
  @Input() refundAmount: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() bookAgain = new EventEmitter<void>();

  onClose(): void {
    this.close.emit();
  }

  onBookAgain(): void {
    this.bookAgain.emit();
  }
}
