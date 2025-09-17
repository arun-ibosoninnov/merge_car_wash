import { Component, EventEmitter, Input, Output, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';
import { ProfileService } from '../../services/profile.service';
import { PackageService } from '../../services/package.service';
import { ApiService } from '../../services/api.service';
import { Subscription, forkJoin } from 'rxjs';


export interface FilterOptions {
  services: string[];
  employees: string[];
  locations: string[];
  statuses: string[];
}

export interface FilterItem {
  value: string;
  label: string;
  checked: boolean;
}

@Component({
  selector: 'app-appointments-filter-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, CheckboxModule],
  templateUrl: './appointments-filter-modal.component.html',
  styleUrl: './appointments-filter-modal.component.scss'
})
export class AppointmentsFilterModalComponent implements OnInit, OnDestroy, OnChanges {
  @Input() isVisible: boolean = false;
  @Input() currentLocationLabels: string[] = []; // Current location selections from toolbar
  @Output() close = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<FilterOptions>();
  @Output() clearFilters = new EventEmitter<void>();
  @Output() locationSelectionChanged = new EventEmitter<string[]>(); // Emit when location selection changes

  services: FilterItem[] = [];

  employees: FilterItem[] = [];

  locations: FilterItem[] = [];

  statuses: FilterItem[] = [
    { value: 'completed', label: 'Completed', checked: false },
    { value: 'confirmed', label: 'Confirmed', checked: false },
    { value: 'pending', label: 'Pending', checked: false },
    { value: 'deleted', label: 'Deleted', checked: false }
  ];

  private locationsSubscription: Subscription = new Subscription();
  private packagesSubscription: Subscription = new Subscription();
  private employeesSubscription: Subscription = new Subscription();

  constructor(
    private profileService: ProfileService,
    private packageService: PackageService,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.loadLocations();
    this.loadPackages();
    this.loadEmployees();
  }

  ngOnDestroy(): void {
    this.locationsSubscription.unsubscribe();
    this.packagesSubscription.unsubscribe();
    this.employeesSubscription.unsubscribe();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Handle changes to currentLocationLabels input
    if (changes['currentLocationLabels'] && !changes['currentLocationLabels'].firstChange) {
      console.log('📍 Filter Modal - Location labels changed:', this.currentLocationLabels);
      this.syncLocationSelections();
    }
  }

  private loadLocations(): void {
    // Load locations if not already loaded
    this.profileService.loadLocations();
    
    // Subscribe to locations observable
    this.locationsSubscription = this.profileService.locations$.subscribe(
      (apiLocations) => {
        this.locations = apiLocations.map(location => ({
          value: location.id,
          label: location.branch,
          checked: false
        }));
        
        // Sync with current location selections after locations are loaded
        this.syncLocationSelections();
      }
    );
  }

  // Method to sync location selections with currentLocationLabels
  private syncLocationSelections(): void {
    if (this.currentLocationLabels && this.currentLocationLabels.length > 0) {
      this.locations.forEach(location => {
        // Check if this location's label matches any of the current selections
        location.checked = this.currentLocationLabels.includes(location.label);
      });
    }
  }

  // Method to handle location checkbox changes
  onLocationChange(location: FilterItem): void {
    // Update the checked state
    location.checked = !location.checked;
    
    // Get all selected location labels
    const selectedLocationLabels = this.locations
      .filter(loc => loc.checked)
      .map(loc => loc.label);
    
    // Emit the change to parent component
    this.locationSelectionChanged.emit(selectedLocationLabels);
  }

  private loadPackages(): void {
    // Load packages from API
    this.packageService.loadPackages();
    
    // Subscribe to packages observable
    this.packagesSubscription = this.packageService.packages$.subscribe(
      (apiPackages) => {
        this.services = apiPackages
          .filter(pkg => pkg.package_status) // Only include active packages
          .map(pkg => ({
            value: pkg.id,
            label: pkg.package_name,
            checked: false
          }));
      }
    );
  }

  private loadEmployees(): void {
    // Subscribe to locations to load employees for all locations
    this.employeesSubscription = this.profileService.locations$.subscribe(
      (apiLocations) => {
        if (apiLocations && apiLocations.length > 0) {
          // Create an array of API calls for each location
          const employeeRequests = apiLocations.map(location => 
            this.apiService.getEmployeesByLocation(location.id)
          );

          // Execute all requests in parallel
          forkJoin(employeeRequests).subscribe({
            next: (responses) => {
              // Combine all employees from all locations
              const allEmployees: any[] = [];
              responses.forEach(response => {
                if (response.status && Array.isArray(response.data)) {
                  allEmployees.push(...response.data);
                }
              });

              // Remove duplicates based on employee ID and transform to FilterItem
              const uniqueEmployees = allEmployees
                .filter((employee, index, self) => 
                  self.findIndex(e => e.id === employee.id) === index
                )
                .map(employee => ({
                  value: employee.id,
                  label: employee.first_name + ' ' + employee.last_name,
                  checked: false
                }));

              this.employees = uniqueEmployees;
            },
            error: (error) => {
              console.error('Error loading employees:', error);
              this.employees = [];
            }
          });
        } else {
          this.employees = [];
        }
      }
    );
  }

  onClose(): void {
    this.close.emit();
  }

  onApplyFilters(): void {
    const filters: FilterOptions = {
      services: this.services.filter(item => item.checked).map(item => item.value),
      employees: this.employees.filter(item => item.checked).map(item => item.value),
      locations: this.locations.filter(item => item.checked).map(item => item.value),
      statuses: this.statuses.filter(item => item.checked).map(item => item.value)
    };
    this.applyFilters.emit(filters);
  }

  onClearFilters(): void {
    this.services.forEach(item => item.checked = false);
    this.employees.forEach(item => item.checked = false);
    this.locations.forEach(item => item.checked = false);
    this.statuses.forEach(item => item.checked = false);
    this.clearFilters.emit();
  }

  onCancel(): void {
    this.close.emit();
  }

  onBackdropClick(event: Event): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  hasActiveFilters(): boolean {
    return this.services.some(item => item.checked) ||
           this.employees.some(item => item.checked) ||
           this.locations.some(item => item.checked) ||
           this.statuses.some(item => item.checked);
  }
}
