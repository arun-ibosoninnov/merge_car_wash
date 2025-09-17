import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-active-account-modal',
  templateUrl: './active-account-modal.component.html',
  styleUrls: ['./active-account-modal.component.scss']
})
export class ActiveAccountModalComponent {
  @Output() onProceed = new EventEmitter<void>();
  @Output() onCancel = new EventEmitter<void>();

  proceed() {
    this.onProceed.emit();
  }

  cancel() {
    this.onCancel.emit();
  }
}
