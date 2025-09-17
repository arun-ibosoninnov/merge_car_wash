import { Component, Output, EventEmitter, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
@Component({
  selector: 'app-empty-package',
  imports: [CommonModule],
  templateUrl: './empty-package.component.html',
  styleUrl: './empty-package.component.scss'
})
export class EmptyPackageComponent {
  @Input() title: string = 'No packages added!';
  @Input() description: string = 'Create wash packages to offer services your customers can choose from.';
  @Input() showAddButton: boolean = true;
  @Output() addPackage = new EventEmitter<void>();

  onAddPackage() {
    this.addPackage.emit();
  }
}
