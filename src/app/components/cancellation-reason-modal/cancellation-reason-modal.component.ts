import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Appointment } from '../../models/appointment.model';
import { Order } from '../../orders/models/order.models';

type CancellableItem = Appointment | Order;

@Component({
  selector: 'app-cancellation-reason-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cancellation-reason-modal.component.html',
  styleUrl: './cancellation-reason-modal.component.scss'
})
export class CancellationReasonModalComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Input() item: CancellableItem | null = null;
  @Output() submit = new EventEmitter<{item: CancellableItem, reason: string}>();
  @Output() close = new EventEmitter<void>();

  selectedReason: string = '';
  otherReason: string = '';
  isOtherSelected: boolean = false;

  cancellationReasons = [
    'Change of plans',
    'Flight cancellation/delay',
    'Safety concerns',
    'Technical problems after booking',
    'Issue with the lot',
    'Found a better lot',
    'QR code not working',
    'Personal emergency',
    'Other'
  ];

  onReasonSelect(reason: string): void {
    this.selectedReason = reason;
    this.isOtherSelected = reason === 'Other';
    if (!this.isOtherSelected) {
      this.otherReason = '';
    }
  }

  onSubmit(): void {
    if (!this.item) return;

    const finalReason = this.isOtherSelected ? this.otherReason : this.selectedReason;
    
    if (!finalReason.trim()) {
      // Show error or validation message
      return;
    }

    this.submit.emit({
      item: this.item,
      reason: finalReason
    });
  }

  onClose(): void {
    this.close.emit();
  }

  get isSubmitDisabled(): boolean {
    if (!this.selectedReason) return true;
    if (this.isOtherSelected && !this.otherReason.trim()) return true;
    if (this.isOtherSelected && this.otherReason.length > 200) return true;
    return false;
  }

  resetForm(): void {
    this.selectedReason = '';
    this.otherReason = '';
    this.isOtherSelected = false;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && changes['isVisible'].currentValue === true) {
      this.resetForm();
    }
  }
}
