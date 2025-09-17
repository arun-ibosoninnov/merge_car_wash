import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Package } from '../../../shared/types';

@Component({
  selector: 'app-package-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './package-card.component.html',
  styleUrls: ['./package-card.component.scss']
})
export class PackageCardComponent {
  @Input() package!: Package;
  @Input() index: number = 0;
  @Output() packageSelected = new EventEmitter<Package>();

  /**
   * Emit package selection event
   */
  onSelectPackage(): void {
    this.packageSelected.emit(this.package);
  }

  /**
   * TrackBy function for package list optimization
   * @param index - Item index
   * @param packageData - Package data
   * @returns Unique identifier for tracking
   */
  trackByPackageId(index: number, packageData: Package): string {
    return packageData.id;
  }
}
