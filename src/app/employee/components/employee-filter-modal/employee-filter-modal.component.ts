import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LocationService } from '../../../services/location.service';
import { Subscription } from 'rxjs';

export interface EmployeeFilterData {
  locations: string[];
  status: 'active' | 'inactive' | null;
}

@Component({
  selector: 'app-employee-filter-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './employee-filter-modal.component.html',
  styleUrls: ['./employee-filter-modal.component.scss']
})
export class EmployeeFilterModalComponent implements OnInit, OnDestroy {
  @Input() isVisible = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() applyFilters = new EventEmitter<EmployeeFilterData>();

  // Filter states
  selectedLocations: string[] = [];
  selectedStatus: 'active' | 'inactive' | null = null;

  // Location data
  locationOptions: { label: string; value: string }[] = [];
  isLoadingLocations = false;
  private locationSubscription?: Subscription;

  constructor(private locationService: LocationService) {}

  ngOnInit(): void {
    this.loadLocations();
  }

  ngOnDestroy(): void {
    if (this.locationSubscription) {
      this.locationSubscription.unsubscribe();
    }
  }

  onClose(): void {
    this.closeModal.emit();
  }

  onModalClick(event: Event): void {
    event.stopPropagation();
  }

  onLocationChange(locationId: string, checked: boolean): void {
    if (checked) {
      if (!this.selectedLocations.includes(locationId)) {
        this.selectedLocations.push(locationId);
      }
    } else {
      this.selectedLocations = this.selectedLocations.filter(id => id !== locationId);
    }
  }

  onStatusChange(status: 'active' | 'inactive', checked: boolean): void {
    if (checked) {
      this.selectedStatus = status;
    } else {
      this.selectedStatus = null;
    }
  }

  onClearFilters(): void {
    this.selectedLocations = [];
    this.selectedStatus = null;
  }

  onApplyFilters(): void {
    const filterData: EmployeeFilterData = {
      locations: this.selectedLocations,
      status: this.selectedStatus
    };
    this.applyFilters.emit(filterData);
    this.onClose();
  }

  private loadLocations(): void {
    this.isLoadingLocations = true;
    
    this.locationSubscription = this.locationService.locations$.subscribe({
      next: (locations) => {
        this.locationOptions = this.locationService.getLocationOptions();
        this.isLoadingLocations = false;
      },
      error: (error) => {
        console.error('Error loading locations:', error);
        this.isLoadingLocations = false;
      }
    });

    // Load locations if not already loaded
    if (this.locationService.getCurrentLocations().length === 0) {
      this.locationService.loadLocations();
    }
  }

  isLocationSelected(locationId: string): boolean {
    return this.selectedLocations.includes(locationId);
  }

  isStatusSelected(status: 'active' | 'inactive'): boolean {
    return this.selectedStatus === status;
  }

  hasActiveFilters(): boolean {
    return this.selectedLocations.length > 0 || this.selectedStatus !== null;
  }
}
