import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ServiceHistoryEntry {
  date: string;
  service: string;
  notes: string;
}

export interface ServiceHistoryModalData {
  fleetName: string;
  history: ServiceHistoryEntry[];
}

@Component({
  selector: 'app-service-history-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './service-history-modal.component.html',
  styleUrls: ['./service-history-modal.component.scss']
})
export class ServiceHistoryModalComponent {
  @Input() set data(value: ServiceHistoryModalData | null) {
    if (value) {
      this.modalData.set(value);
      this.showModal.set(true);
    }
  }
  @Output() closeModal = new EventEmitter<void>();

  readonly showModal = signal<boolean>(false);
  readonly modalData = signal<ServiceHistoryModalData | null>(null);

  onClose(): void {
    this.showModal.set(false);
    this.closeModal.emit();
  }

  onOkay(): void {
    this.onClose();
  }
}
