import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '../../orders/models/order.models';
import { CancellationReasonModalComponent } from '../cancellation-reason-modal/cancellation-reason-modal.component';

@Component({
  selector: 'app-cancel-order-modal',
  standalone: true,
  imports: [CommonModule, CancellationReasonModalComponent],
  templateUrl: './cancel-order-modal.component.html',
  styleUrls: ['./cancel-order-modal.component.scss']
})
export class CancelOrderModalComponent {
  @Input() order: Order | null = null;
  @Input() isOpen: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<{ order: Order; reason: string }>();

  showCancellationReasonModal: boolean = false;

  onClose(): void {
    this.close.emit();
  }

  onConfirm(): void {
    if (this.order) {
      this.showCancellationReasonModal = true;
    }
  }

  onCancel(): void {
    this.close.emit();
  }

  onCancellationReasonConfirm(data: { item: Order | any; reason: string }): void {
    this.showCancellationReasonModal = false;
    this.confirm.emit({ order: data.item, reason: data.reason });
  }

  onCancellationReasonClose(): void {
    this.showCancellationReasonModal = false;
  }
}
