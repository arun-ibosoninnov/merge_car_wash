import { Component, Input, OnInit, ViewChild, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Table, TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { PackageService } from '../../services/package.service';
import { Observable } from 'rxjs';
import { OverlayPanel, OverlayPanelModule } from 'primeng/overlaypanel';
import { CheckboxModule } from 'primeng/checkbox';
import { ProfileService } from '../../services/profile.service';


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
  features_tooltip?: string;
  status_str?: string;
}

@Component({
  selector: 'app-package-table',
  standalone: true,
  imports: [CommonModule, TableModule, DropdownModule, FormsModule, ButtonModule, InputTextModule, TooltipModule, OverlayPanelModule, CheckboxModule],
  templateUrl: './package-table.component.html',
  styleUrls: ['./package-table.component.scss']
})
export class PackageTableComponent implements OnInit {
  @ViewChild('dt') dt!: Table;
  @ViewChild('washTypeFilterPanel') washTypeFilterPanel!: OverlayPanel;
  @ViewChild('statusFilterPanel') statusFilterPanel!: OverlayPanel;
  @ViewChild('locationFilterPanel') locationFilterPanel!: OverlayPanel;
  @ViewChild('actionMenuPanel') actionMenuPanel!: OverlayPanel;

  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() duplicate = new EventEmitter<any>();

  packages$: Observable<any[]>;
  @Input() packages: any[] = [];
  // External loading input (optional). If not provided, internal loading is used
  @Input() loading: boolean | null = null;
  private internalLoading = false;
  // Number of rows shown in table (and skeleton)
  rows = 5;
  // Skeleton placeholder rows
  skeletonRows: Array<{ __skeleton: true; id: number }> = Array.from({ length: 10 }, (_, i) => ({ __skeleton: true, id: i }));
  washTypeOptions: any[] = [];
  statusOptions: any[] = [];
  locationOptions: any[] = [];
  displayWashTypeFilter = false;
  selectedWashTypes: string[] = [];
  selectedStatus: string[] = [];
  selectedLocations: string[] = [];

  // Filter panel visibility states
  isWashTypeFilterOpen = false;
  isStatusFilterOpen = false;
  isLocationFilterOpen = false;

  // Custom sort properties
  currentSortField: string = '';
  currentSortOrder: 'asc' | 'desc' | '' = '';


  constructor(
    private packageService: PackageService, 
    private profileService: ProfileService,
    private cdr: ChangeDetectorRef
  ) {
    this.packages$ = this.packageService.packages$;
  }

  ngOnInit(): void {
    // Start internal loading before initial load
    this.internalLoading = true;
    this.packages$.subscribe(packages => {
      // Update local packages and filters when data arrives
      this.packages = packages;
      this.populateFilters(packages);
      this.internalLoading = false;
      // Sync skeleton rows to row count
      this.skeletonRows = Array.from({ length: this.rows }, (_, i) => ({ __skeleton: true, id: i }));
    });
    this.loadLocations();
    this.loadPackages(); // Initial load
  }



  currentPackage: any = null;

  setCurrentPackage(packageItem: any): void {
    this.currentPackage = packageItem;
  }

  onEditPackage(): void {
    if (this.currentPackage) {
      this.edit.emit(this.currentPackage);
    }
  }

  onDuplicatePackage(): void {
    if (this.currentPackage) {
      this.duplicate.emit(this.currentPackage);
    }
  }

  onDeletePackage(): void {
    if (this.currentPackage) {
      this.delete.emit(this.currentPackage);
    }
  }

  showActionMenu(event: Event, packageItem: any): void {
    event.preventDefault();
    event.stopPropagation();
    this.setCurrentPackage(packageItem);
    if (this.actionMenuPanel) {
      this.actionMenuPanel.toggle(event);
    }
  }

  loadPackages(): void {
    this.internalLoading = true;
    // Prepare skeleton rows based on rows per page
    this.skeletonRows = Array.from({ length: this.rows }, (_, i) => ({ __skeleton: true, id: i }));
    const params = this.buildParams();
    this.packageService.loadPackages(params);
  }

  buildParams(): any {
    const params: any = {};
    
    // Always include package_status=true if active status is selected
    if (this.selectedStatus.includes('active')) {
      params.package_status = 'true';
    } else if (this.selectedStatus.includes('inactive')) {
      params.package_status = 'false';
    }
    
    // Add wash types - convert to underscore format for API
    if (this.selectedWashTypes.length > 0 && this.selectedWashTypes.length < 2) {
      const washTypes = this.selectedWashTypes.map(type => 
        type === 'single wash'
          ? 'single_wash'
          : (type === 'monthly membership'
              ? 'monthly_membership'
              : (type === 'detailing'
                  ? 'detailing'
                  : type))
      );
      params.wash_types = washTypes.join(',');
    }
    
    // Add locations
    if (this.selectedLocations?.length > 0) {
      params.locations = this.selectedLocations.join(',');
    }
    
    return params;
  }

  populateFilters(packages: Package[]): void {
    // this.washTypeOptions = [...new Set(packages.flatMap(p => p.wash_types))].map(wt => ({ label: wt, value: wt }));
    this.washTypeOptions = [
      { label: 'Single Wash', value: 'single wash' },
      { label: 'Monthly Membership', value: 'monthly membership' },
      { label: 'Detailing', value: 'detailing' }
    ];
    this.statusOptions = [{ label: 'Active', value: 'active' }, { label: 'Inactive', value: 'inactive' }];
  }

  loadLocations(): void {
    this.profileService.locations$.subscribe(locations => {
      this.locationOptions = locations?.map((loc: any) => ({ label: loc.branch, value: loc.id }));
    });
    // Initialize locations load
    this.profileService.loadLocations();
  }

  onFilterChange(): void {
    this.loadPackages();
  }

  onGlobalFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.dt.filterGlobal(value, 'contains');
  }

  toggleWashTypeFilter(event: Event) {
    this.isWashTypeFilterOpen = !this.isWashTypeFilterOpen;
    this.washTypeFilterPanel.toggle(event);
  }

  applyWashTypeFilter() {
    this.loadPackages();
    this.isWashTypeFilterOpen = false;
    this.washTypeFilterPanel.hide();
  }

  clearWashTypeFilter() {
    this.selectedWashTypes = [];
    this.loadPackages();
    this.isWashTypeFilterOpen = false;
    this.washTypeFilterPanel.hide();
  }

  toggleStatusFilter(event: Event) {
    this.isStatusFilterOpen = !this.isStatusFilterOpen;
    this.statusFilterPanel.toggle(event);
  }

  applyStatusFilter() {
    this.loadPackages();
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
  }

  clearStatusFilter() {
    this.selectedStatus = [];
    this.loadPackages();
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
  }

  // Add this method to check if status filter has values
  get hasStatusFilterValues(): boolean {
    return this.selectedStatus.length > 0;
  }

  toggleLocationFilter(event: Event) {
    this.isLocationFilterOpen = !this.isLocationFilterOpen;
    this.locationFilterPanel.toggle(event);
  }

  applyLocationFilter() {
    this.loadPackages();
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide();
  }

  clearLocationFilter() {
    this.selectedLocations = [];
    this.loadPackages();
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide();
  }

  // Add these getters for the other filters
  get hasWashTypeFilterValues(): boolean {
    return this.selectedWashTypes.length > 0;
  }

  get hasLocationFilterValues(): boolean {
    return this.selectedLocations.length > 0;
  }





    // Get sort icon for a field
  getSortIcon(field: string): string {
    if (this.currentSortField !== field || !this.currentSortOrder) {
      return 'assets/images/package/tabler_arrows-sort.svg';
    }
    
    // Use letter-based icons for package_name field
    if (field === 'package_name') {
      if (this.currentSortOrder === 'asc') {
        return 'assets/images/customer/tabler_sort-ascending-letters.svg';
      } else {
        return 'assets/images/customer/sort-descending-letters.svg';
      }
    }
    
    // Use number-based icons for other fields
    if (this.currentSortOrder === 'asc') {
      return 'assets/images/package/sort-ascending-numbers.svg';
    } else {
      return 'assets/images/package/sort-descending-numbers.svg';
    }
  }

  // Custom sort function for PrimeNG table
  customSort(event: any) {
    // Update our tracking variables
    this.currentSortField = event.field || '';
    this.currentSortOrder = event.order === 1 ? 'asc' : event.order === -1 ? 'desc' : '';

    const numericFields = [
      'single_list_price',
      'single_strikeoff_price',
      'monthly_list_price',
      'monthly_strikeoff_price',
      'family_discount'
    ];

    // Perform the sorting
    event.data.sort((data1: any, data2: any) => {
      const value1 = this.getFieldValue(data1, event.field);
      const value2 = this.getFieldValue(data2, event.field);

      let result = null;

      if (value1 == null && value2 != null) {
        result = -1;
      } else if (value1 != null && value2 == null) {
        result = 1;
      } else if (value1 == null && value2 == null) {
        result = 0;
      } else if (numericFields.includes(event.field)) {
        // Handle numeric sorting for specified fields
        const num1 = parseFloat(value1);
        const num2 = parseFloat(value2);

        if (isNaN(num1) && isNaN(num2)) {
          result = 0;
        } else if (isNaN(num1)) {
          result = -1;
        } else if (isNaN(num2)) {
          result = 1;
        } else {
          result = num1 - num2;
        }
      } else if (typeof value1 === 'string' && typeof value2 === 'string') {
        // Handle string sorting
        result = value1.localeCompare(value2);
      } else {
        // Handle other types of sorting
        result = (value1 < value2) ? -1 : (value1 > value2) ? 1 : 0;
      }

      return (event.order * result);
    });

    // Force change detection
    this.cdr.detectChanges();
  }

  // Helper method to get field value from object
  private getFieldValue(obj: any, field: string): any {
    return field.split('.').reduce((o, f) => o && o[f], obj);
  }

  // Unified loading getter
  get isLoading(): boolean {
    return (this.loading ?? this.internalLoading) === true;
  }

  // More reliable mobile/tablet detection
  get isMobileOrTablet(): boolean {
    // Check for user agent patterns
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    
    // Check screen size (common mobile/tablet breakpoints)
    const isSmallScreen = window.matchMedia('(max-width: 1024px)').matches;
    
    // Check for touch with screen size consideration
    const isTouchWithSmallScreen = (
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) && 
      isSmallScreen
    );
    
    // Check for specific mobile/tablet indicators
    const hasMobileUA = mobileRegex.test(userAgent);
    
    // Combine checks for better accuracy
    return hasMobileUA || isTouchWithSmallScreen;
  }

  // For backward compatibility, keeping the old property name
  get isTouch(): boolean {
    return this.isMobileOrTablet;
  }

  // Calculate family plan price (single_list_price - family_discount)
  calculateFamilyPlanPrice(singleListPrice: string, familyDiscount: string): number {
    const listPrice = parseFloat(singleListPrice) || 0;
    const discount = parseFloat(familyDiscount) || 0;
    return listPrice - discount;
  }
} 