import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { ProfileService } from '../../services/profile.service';

export interface FilterOptions {
  carWashTypes: string[];
  statuses: string[];
  locations: string[];
  sortBy: string;
}

export interface SortOption {
  field: string;
  order: 'asc' | 'desc';
}

export interface FilterParams {
  package_status?: string;
  wash_types?: string;
  locations?: string;
  sort_by?: string;
}

@Component({
  selector: 'app-package-filter-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, CheckboxModule, RadioButtonModule],
  templateUrl: './package-filter-modal.component.html',
  styleUrls: ['./package-filter-modal.component.scss']
})
export class PackageFilterModalComponent implements OnInit {
  @Input() set isVisible(value: boolean) {
    console.log('Modal isVisible set to:', value);
    this._isVisible = value;
  }
  get isVisible(): boolean {
    return this._isVisible;
  }
  private _isVisible: boolean = false;
  
  @Input() set currentFilters(filters: FilterOptions | null) {
    if (filters) {
      this.selectedCarWashTypes = [...filters.carWashTypes];
      this.selectedStatuses = [...filters.statuses];
      this.selectedLocations = [...filters.locations];
      this.selectedSortBy = filters.sortBy;
    }
  }
  
  @Output() closeModal = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<FilterOptions>();
  @Output() clearFilters = new EventEmitter<void>();
  @Output() sortTable = new EventEmitter<SortOption>();

  // Filter options
  selectedCarWashTypes: string[] = [];
  selectedStatuses: string[] = [];
  selectedLocations: string[] = [];
  selectedSortBy: string = '';

  // Available options (can be passed as inputs or fetched from service)
  carWashTypeOptions = [
    { value: 'monthly-membership', label: 'Monthly Membership' },
    { value: 'single-wash', label: 'Single Wash' },
    { value: 'detailing', label: 'Detailing' }
  ];

  statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' }
  ];

  locationOptions: any[] = [];

  sortByOptions = [
    { value: 'list-price-high-low', label: 'List Price High to Low' },
    { value: 'list-price-low-high', label: 'List Price Low to High' },
    { value: 'strikeoff-price-high-low', label: 'Strike-off Price High to Low' },
    { value: 'strikeoff-price-low-high', label: 'Strike-off Price Low to High' },
    { value: 'family-plan-high-low', label: 'Family Plan Price High to Low' },
    { value: 'family-plan-low-high', label: 'Family Plan Price Low to High' },
    { value: 'recently-updated', label: 'Recently Updated' },
    { value: 'earliest-updated', label: 'Earliest Updated' }
  ];

  constructor(private profileService: ProfileService) {}

  ngOnInit(): void {
    this.loadLocations();
  }

  loadLocations(): void {
    this.profileService.locations$.subscribe(locations => {
      this.locationOptions = locations.map((loc: any) => ({ label: loc.branch, value: loc.id }));
    });
    // Initialize locations load
    this.profileService.loadLocations();
  }

  // No need for manual change handlers with PrimeNG and ngModel
  // The selectedCarWashTypes, selectedStatuses, selectedLocations, and selectedSortBy
  // are automatically updated through two-way binding

  onClose() {
    this.closeModal.emit();
  }

  onCancel() {
    this.closeModal.emit();
  }

  onClearFilters() {
    this.selectedCarWashTypes = [];
    this.selectedStatuses = [];
    this.selectedLocations = [];
    this.selectedSortBy = '';
    this.clearFilters.emit();
  }

  onApplyFilters() {
    const filters: FilterOptions = {
      carWashTypes: this.selectedCarWashTypes,
      statuses: this.selectedStatuses,
      locations: this.selectedLocations,
      sortBy: this.selectedSortBy
    };
    
    // Emit filter application
    this.applyFilters.emit(filters);
    
    // Handle sorting separately - trigger table column sorting
    if (this.selectedSortBy) {
      const sortMapping = this.getSortFieldMapping();
      const sortOption = sortMapping[this.selectedSortBy];
      if (sortOption) {
        this.sortTable.emit(sortOption);
      }
    }
  }

  buildApiParams(): FilterParams {
    const params: FilterParams = {};
    
    // Handle status filter - same as package table component
    if (this.selectedStatuses.includes('active')) {
      params.package_status = 'true';
    } else if (this.selectedStatuses.includes('inactive')) {
      params.package_status = 'false';
    }
    
    // Handle wash types - convert to underscore format for API
    if (this.selectedCarWashTypes.length > 0 && this.selectedCarWashTypes.length < 2) {
      const washTypes = this.selectedCarWashTypes.map(type => 
        type === 'single-wash' 
          ? 'single_wash' 
          : (type === 'monthly-membership' 
              ? 'monthly_membership' 
              : (type === 'detailing' 
                  ? 'detailing' 
                  : type))
      );
      params.wash_types = washTypes.join(',');
    }
    
    // Handle locations
    if (this.selectedLocations.length > 0) {
      params.locations = this.selectedLocations.join(',');
    }
    
    // Note: sort_by is handled separately by triggering table column sorting
    
    return params;
  }

  // Map filter sort options to table column fields
  getSortFieldMapping(): { [key: string]: { field: string, order: 'asc' | 'desc' } } {
    return {
      'list-price-high-low': { field: 'single_list_price', order: 'desc' },
      'list-price-low-high': { field: 'single_list_price', order: 'asc' },
      'strikeoff-price-high-low': { field: 'single_strikeoff_price', order: 'desc' },
      'strikeoff-price-low-high': { field: 'single_strikeoff_price', order: 'asc' },
      'family-plan-high-low': { field: 'monthly_list_price', order: 'desc' },
      'family-plan-low-high': { field: 'monthly_list_price', order: 'asc' },
      'recently-updated': { field: 'updated_at', order: 'desc' },
      'earliest-updated': { field: 'updated_at', order: 'asc' }
    };
  }

  // No need for these helper methods with PrimeNG ngModel binding
  // The components automatically handle the checked state

  hasActiveFilters(): boolean {
    return this.selectedCarWashTypes.length > 0 || 
           this.selectedStatuses.length > 0 || 
           this.selectedLocations.length > 0 || 
           this.selectedSortBy !== '';
  }
} 