import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-cancellation-success-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cancellation-success-modal.component.html',
  styleUrl: './cancellation-success-modal.component.scss'
})
export class CancellationSuccessModalComponent {
  @Input() isVisible: boolean = false;
  @Output() okay = new EventEmitter<void>();
  @Output() createAnother = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  onOkay(): void {
    this.okay.emit();
  }

  onCreateAnother(): void {
    this.createAnother.emit();
  }

  onClose(): void {
    this.close.emit();
  }
}
