import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-delete-package-modal',
  templateUrl: './delete-package-modal.component.html',
  styleUrls: ['./delete-package-modal.component.scss']
})
export class DeletePackageModalComponent {
  @Input() package: any;
  @Output() close = new EventEmitter<void>();
  @Output() confirm = new EventEmitter<any>();

  onClose(): void {
    this.close.emit();
  }

  onConfirm(): void {
    this.confirm.emit(this.package);
  }
}
