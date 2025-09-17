import { Component, EventEmitter, Input, Output, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProfileService } from '../../services/profile.service';
import { Subscription } from 'rxjs';
import { AppointmentsFilterModalComponent, FilterOptions } from '../appointments-filter-modal/appointments-filter-modal.component';

export interface ViewType {
  value: 'list' | 'calendar';
  label: string;
  icon: string;
}

export interface LocationOption {
  value: string;
  label: string;
  selected?: boolean;
}

@Component({
  selector: 'app-appointments-toolbar',
  standalone: true,
  imports: [CommonModule, FormsModule, AppointmentsFilterModalComponent],
  templateUrl: './appointments-toolbar.component.html',
  styleUrl: './appointments-toolbar.component.scss'
})
export class AppointmentsToolbarComponent implements OnInit, OnDestroy {
  @Input() searchPlaceholder: string = 'Search for appointments.';
  @Input() selectedView: 'list' | 'calendar' = 'calendar';
  @Input() selectedLocation: string = '';
  @Input() activeFilters: FilterOptions | null = null; // Add input for active filters
  locations: LocationOption[] = [];
  tempSelectedLocations: Set<string> = new Set(); // For temporary selection during dropdown open
  selectedLocationLabels: string[] = []; // Store selected location labels

  @Output() searchChanged = new EventEmitter<string>();
  @Output() viewChanged = new EventEmitter<'list' | 'calendar'>();
  @Output() locationChanged = new EventEmitter<string[]>();
  @Output() filterClicked = new EventEmitter<void>();
  @Output() filtersApplied = new EventEmitter<FilterOptions>();
  @Output() filtersCleared = new EventEmitter<void>();
  @Output() locationSelectionFromModal = new EventEmitter<string[]>(); // Emit when location selection changes in modal

  searchTerm: string = '';
  isLocationDropdownOpen: boolean = false;
  isFilterModalOpen: boolean = false;
  private locationsSubscription: Subscription = new Subscription();

  viewTypes: ViewType[] = [
    { value: 'list', label: 'List', icon: 'list-details' },
    { value: 'calendar', label: 'Calendar', icon: 'calendar' }
  ];

  constructor(private profileService: ProfileService) {}

  ngOnInit(): void {
    this.loadLocations();
  }

  ngOnDestroy(): void {
    this.locationsSubscription.unsubscribe();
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
          selected: location.id === this.selectedLocation
        }));
        
        // Set default selected location if none is set
        if (!this.selectedLocation && this.locations.length > 0) {
          this.selectedLocation = this.locations[0].value;
          this.locations[0].selected = true;
          this.tempSelectedLocations.add(this.selectedLocation);
          // Emit the default location change to parent component
          this.locationChanged.emit([this.selectedLocation]);
        } else if (this.selectedLocation) {
          this.tempSelectedLocations.add(this.selectedLocation);
        }
      }
    );
  }

  onSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value;
    this.searchChanged.emit(this.searchTerm);
  }

  onViewSelect(view: 'list' | 'calendar'): void {
    this.selectedView = view;
    this.viewChanged.emit(view);
  }

  toggleLocationDropdown(): void {
    this.isLocationDropdownOpen = !this.isLocationDropdownOpen;
    if (this.isLocationDropdownOpen) {
      // Initialize temp selection with current selection
      this.tempSelectedLocations.clear();
      // Add all currently selected location IDs to temp selection
      this.selectedLocationLabels.forEach(label => {
        const location = this.locations.find(loc => loc.label === label);
        if (location) {
          this.tempSelectedLocations.add(location.value);
        }
      });
    }
  }

  onLocationToggle(locationValue: string): void {
    if (this.tempSelectedLocations.has(locationValue)) {
      this.tempSelectedLocations.delete(locationValue);
    } else {
      this.tempSelectedLocations.add(locationValue);
    }
  }

  onLocationApply(): void {
    // Apply the temporary selection
    const selectedArray = Array.from(this.tempSelectedLocations);
    if (selectedArray.length > 0) {
      this.selectedLocation = selectedArray[0]; // For backward compatibility
      // Update the locations array to reflect the selection
      this.locations.forEach(location => {
        location.selected = selectedArray.includes(location.value);
      });
      
      // Get the labels for selected locations
      this.selectedLocationLabels = selectedArray.map(locationId => {
        const location = this.locations.find(loc => loc.value === locationId);
        return location ? location.label : locationId;
      });
      
      // Emit the location labels to parent component to trigger API reload
      this.locationChanged.emit(this.selectedLocationLabels);
    } else {
      this.selectedLocationLabels = [];
      this.locationChanged.emit([]);
    }
    this.isLocationDropdownOpen = false;
  }

  onLocationCancel(): void {
    // Reset temp selection to current selection
    this.tempSelectedLocations.clear();
    if (this.selectedLocation) {
      this.tempSelectedLocations.add(this.selectedLocation);
    }
    this.isLocationDropdownOpen = false;
  }

  onLocationClear(): void {
    // Clear all selections
    this.tempSelectedLocations.clear();
    this.selectedLocation = '';
    this.selectedLocationLabels = [];
    this.locationChanged.emit([]);
  }

  isLocationSelected(locationValue: string): boolean {
    return this.tempSelectedLocations.has(locationValue);
  }

  onFilterClick(): void {
    this.isFilterModalOpen = true;
    this.filterClicked.emit();
  }

  onFilterModalClose(): void {
    this.isFilterModalOpen = false;
  }

  onFiltersApplied(filters: FilterOptions): void {
    this.filtersApplied.emit(filters);
    this.isFilterModalOpen = false;
  }

  onFiltersCleared(): void {
    this.filtersCleared.emit();
    this.isFilterModalOpen = false;
  }

  onLocationSelectionFromModal(locationLabels: string[]): void {
    console.log('📍 Toolbar - Location selection changed in modal:', locationLabels);
    
    // Update the toolbar's location state
    this.selectedLocationLabels = locationLabels;
    
    // Update tempSelectedLocations for the dropdown
    this.tempSelectedLocations.clear();
    locationLabels.forEach(label => {
      const location = this.locations.find(loc => loc.label === label);
      if (location) {
        this.tempSelectedLocations.add(location.value);
      }
    });
    
    // Update the locations array to reflect the selection
    this.locations.forEach(location => {
      location.selected = this.tempSelectedLocations.has(location.value);
    });
    
    // Emit the change to parent component
    this.locationSelectionFromModal.emit(locationLabels);
  }

  getSelectedLocationLabel(): string {
    if (this.tempSelectedLocations.size === 0) {
      return 'Select Location';
    } else if (this.tempSelectedLocations.size === 1) {
      const location = this.locations.find(loc => loc.value === Array.from(this.tempSelectedLocations)[0]);
      return location ? location.label : 'Select Location';
    } else {
      return `${this.tempSelectedLocations.size} locations`;
    }
  }

  // Close dropdown when clicking outside
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.location-dropdown')) {
      this.isLocationDropdownOpen = false;
    }
  }

  // Calculate the number of active filters
  getActiveFilterCount(): number {
    if (!this.activeFilters) {
      return 0;
    }
    
    let count = 0;
    count += this.activeFilters.services?.length || 0;
    count += this.activeFilters.employees?.length || 0;
    count += this.activeFilters.locations?.length || 0;
    count += this.activeFilters.statuses?.length || 0;
    
    return count;
  }
}
