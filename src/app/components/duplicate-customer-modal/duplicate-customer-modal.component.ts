import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DuplicateCustomerData {
  name: string;
  email: string;
  contact: string;
  initials: string;
}

@Component({
  selector: 'app-duplicate-customer-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './duplicate-customer-modal.component.html',
  styleUrls: ['./duplicate-customer-modal.component.scss']
})
export class DuplicateCustomerModalComponent {
  @Input() isOpen = false;
  @Input() existingCustomer: DuplicateCustomerData | null = null;
  @Input() isCreatingCustomer = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() updateExisting = new EventEmitter<void>();
  @Output() createNew = new EventEmitter<void>();

  onCancel() {
    this.closeModal.emit();
  }

  onUpdateExisting() {
    this.updateExisting.emit();
    this.closeModal.emit();
  }

  onCreateNew() {
    this.createNew.emit();
    this.closeModal.emit();
  }
} 