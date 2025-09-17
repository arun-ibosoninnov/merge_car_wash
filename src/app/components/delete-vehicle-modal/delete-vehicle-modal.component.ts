import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-delete-vehicle-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delete-vehicle-modal.component.html',
  styleUrls: ['./delete-vehicle-modal.component.scss']
})
export class DeleteVehicleModalComponent {
  @Input() isVisible: boolean = false;
  @Input() isLoading: boolean = false;
  @Input() vehicle: any = null;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<any>();

  onClose(): void {
    this.close.emit();
  }

  onConfirm(): void {
    if (this.vehicle) {
      this.confirm.emit(this.vehicle);
    }
  }

  onBackdropClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
