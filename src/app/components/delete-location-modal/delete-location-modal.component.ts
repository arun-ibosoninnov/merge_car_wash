import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-delete-location-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './delete-location-modal.component.html',
  styleUrls: ['./delete-location-modal.component.scss']
})
export class DeleteLocationModalComponent {
  @Input() location: any;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<any>();

  onClose(): void {
    this.close.emit();
  }

  onConfirm(): void {
    this.confirm.emit(this.location);
  }
} 