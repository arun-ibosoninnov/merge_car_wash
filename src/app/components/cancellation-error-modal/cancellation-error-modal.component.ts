import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-cancellation-error-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cancellation-error-modal.component.html',
  styleUrl: './cancellation-error-modal.component.scss'
})
export class CancellationErrorModalComponent {
  @Input() isVisible: boolean = false;
  @Output() okay = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  onOkay(): void {
    this.okay.emit();
  }

  onClose(): void {
    this.close.emit();
  }
}
