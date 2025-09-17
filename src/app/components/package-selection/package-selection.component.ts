import { Component, OnInit, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PackageService } from '../../services/package.service';
import { Package } from '../../shared/types';
import { Observable, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';

interface SelectablePackage extends Package {
  selected?: boolean;
}

@Component({
  selector: 'app-package-selection',
  templateUrl: './package-selection.component.html',
  styleUrls: ['./package-selection.component.scss'],
  standalone: true,
  imports: [CommonModule]
})
export class PackageSelectionComponent implements OnInit {
  @Output() packageSelected = new EventEmitter<string>();
  @Output() hasPackagesChange = new EventEmitter<boolean>();
  
  packages$: Observable<SelectablePackage[]>;
  private selectedPackage = new BehaviorSubject<SelectablePackage | null>(null);

  constructor(private packageService: PackageService) {
    this.packages$ = this.packageService.packages$.pipe(
      map(packages => {
        return packages.map((p, index) => ({ ...p, selected: index === 0 }));
      })
    );

    this.packages$.subscribe(packages => {
      // Emit hasPackages status
      this.hasPackagesChange.emit(packages.length > 0);
      
      if (packages.length > 0) {
        this.selectedPackage.next(packages[0]);
        // Emit the first package ID by default
        this.packageSelected.emit(packages[0].id);
      }
    });
  }

  ngOnInit(): void {
    this.packageService.loadPackages({ wash_types: 'detailing' });
  }

  selectPackage(selectedPackage: SelectablePackage) {
    this.selectedPackage.next(selectedPackage);
    this.packages$ = this.packages$.pipe(
      map(packages => packages.map(p => ({ ...p, selected: p.id === selectedPackage.id })))
    );
    // Emit the selected package ID
    this.packageSelected.emit(selectedPackage.id);
  }
}
