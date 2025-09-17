import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { Appointment } from '../../models/appointment.model';

@Component({
  selector: 'app-mark-complete-modal',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './mark-complete-modal.component.html',
  styleUrl: './mark-complete-modal.component.scss'
})
export class MarkCompleteModalComponent {
  @Input() isVisible: boolean = false;
  @Input() appointment: Appointment | null = null;
  @Output() confirm = new EventEmitter<Appointment>();
  @Output() cancel = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  onConfirm(): void {
    if (this.appointment) {
      this.confirm.emit(this.appointment);
    }
  }

  onCancel(): void {
    this.cancel.emit();
  }

  onClose(): void {
    this.close.emit();
  }
}
