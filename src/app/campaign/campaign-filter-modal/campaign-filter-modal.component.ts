import { Component, EventEmitter, Input, Output, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { ProfileService } from '../../services/profile.service';

export interface CampaignFilterOptions {
  statuses: string[];
  campaignTypes: string[];
  locations: string[];
  sortBy: string;
}

export interface FilterItem {
  value: string;
  label: string;
  checked: boolean;
}

export interface SortOption {
  value: string;
  label: string;
  selected: boolean;
}

@Component({
  selector: 'app-campaign-filter-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, CheckboxModule, RadioButtonModule],
  templateUrl: './campaign-filter-modal.component.html',
  styleUrl: './campaign-filter-modal.component.scss'
})
export class CampaignFilterModalComponent implements OnInit, OnDestroy, OnChanges {
  @Input() isVisible: boolean = false;
  @Input() currentLocationLabels: string[] = []; // Current location selections from toolbar
  @Output() close = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<CampaignFilterOptions>();
  @Output() clearFilters = new EventEmitter<void>();
  @Output() locationSelectionChanged = new EventEmitter<string[]>(); // Emit when location selection changes

  statuses: FilterItem[] = [
    { value: 'active', label: 'Active', checked: false },
    { value: 'scheduled', label: 'Scheduled', checked: false },
    { value: 'stopped', label: 'Stopped', checked: false },
    { value: 'completed', label: 'Completed', checked: false },
    { value: 'draft', label: 'Draft', checked: false }
  ];

  campaignTypes: FilterItem[] = [
    { value: 'email', label: 'Email', checked: false },
    { value: 'text-message', label: 'Text Message', checked: false },
    { value: 'facebook', label: 'Facebook', checked: false },
    { value: 'google', label: 'Google', checked: false }
  ];

  locations: FilterItem[] = [];

  sortOptions: SortOption[] = [
    { value: 'name-asc', label: 'Name in ascending order', selected: false },
    { value: 'name-desc', label: 'Name in descending order', selected: false }
  ];

  private locationsSubscription: any;

  constructor(private profileService: ProfileService) {}

  ngOnInit(): void {
    this.loadLocations();
  }

  ngOnDestroy(): void {
    if (this.locationsSubscription) {
      this.locationsSubscription.unsubscribe();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Handle changes to currentLocationLabels input
    if (changes['currentLocationLabels'] && !changes['currentLocationLabels'].firstChange) {
      console.log('📍 Campaign Filter Modal - Location labels changed:', this.currentLocationLabels);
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

  // Method to handle sort option changes
  onSortChange(selectedSort: SortOption): void {
    // Unselect all other options
    this.sortOptions.forEach(option => {
      option.selected = option.value === selectedSort.value;
    });
  }

  onClose(): void {
    this.close.emit();
  }

  onApplyFilters(): void {
    const filters: CampaignFilterOptions = {
      statuses: this.statuses.filter(item => item.checked).map(item => item.value),
      campaignTypes: this.campaignTypes.filter(item => item.checked).map(item => item.value),
      locations: this.locations.filter(item => item.checked).map(item => item.value),
      sortBy: this.sortOptions.find(option => option.selected)?.value || ''
    };
    this.applyFilters.emit(filters);
  }

  onClearFilters(): void {
    this.statuses.forEach(item => item.checked = false);
    this.campaignTypes.forEach(item => item.checked = false);
    this.locations.forEach(item => item.checked = false);
    this.sortOptions.forEach(option => option.selected = false);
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
    return this.statuses.some(item => item.checked) ||
           this.campaignTypes.some(item => item.checked) ||
           this.locations.some(item => item.checked) ||
           this.sortOptions.some(option => option.selected);
  }
}
