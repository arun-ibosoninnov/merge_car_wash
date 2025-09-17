import { Component, EventEmitter, Input, Output } from '@angular/core';
import { PackageService } from '../../services/package.service';
import { Observable } from 'rxjs';
import { PackageGridCardComponent } from '../package-grid-card/package-grid-card.component';
import { CommonModule } from '@angular/common';

interface Package {
  id: string;
  package_name: string;
  wash_types: string[];
  features: string[];
  package_status: boolean;
  family_plan: boolean;
  family_vehicles_count: number;
  family_discount: string;
  license_plate_needed: boolean;
  theme_color: string;
  single_list_price: string;
  single_strikeoff_price: string;
  monthly_list_price: string;
  monthly_strikeoff_price: string;
  wash_count_period: string;
  wash_count_frequency: number;
  status: boolean;
  created_at: string;
  updated_at: string;
  locations: { id: string; name: string }[];
  locations_str?: string;
  locations_tooltip?: string;
  status_str?: string;
}

@Component({
  selector: 'app-package-grid',
  standalone: true,
  imports: [PackageGridCardComponent, CommonModule],
  templateUrl: './package-grid.component.html',
  styleUrl: './package-grid.component.scss'
})
export class PackageGridComponent {
  @Input() packages: any[] = [];
  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() duplicate = new EventEmitter<any>();
  packages$: Observable<Package[]>;

  constructor(private packageService: PackageService) {
    this.packages$ = this.packageService.packages$;
  }

  editPackage(pkg: any) {
    this.edit.emit(pkg);
  }

  deletePackage(pkg: any) {
    this.delete.emit(pkg);
  }

  duplicatePackage(pkg: any) {
    this.duplicate.emit(pkg);
  }
}
