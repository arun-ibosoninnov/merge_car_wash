import { Component, EventEmitter, Output, Input, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FleetFilter } from '../../models/fleet.model';

@Component({
  selector: 'app-fleet-filter-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="filter-modal-overlay" (click)="onClose()">
      <div class="filter-modal" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="filter-modal-header">
          <div class="header-content">
            <h3 class="header-title">Filters</h3>
            <button class="close-btn" (click)="onClose()">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M9 3L3 9M3 3L9 9" stroke="#555963" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
        
        <!-- Scrollable Filter Content -->
        <div class="filter-content-scrollable">
          <div class="filter-sections">
            <!-- Vehicle Type Section -->
            <div class="filter-section">
              <h4 class="section-title">Vehicle Type</h4>
              <div class="checkbox-grid">
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('SUV')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('SUV')" (change)="onVehicleTypeChange('SUV')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">SUV</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Box Truck')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Box Truck')" (change)="onVehicleTypeChange('Box Truck')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Box Truck</span>
                  </label>
                </div>
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Bus')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Bus')" (change)="onVehicleTypeChange('Bus')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Bus</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Pickup Truck')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Pickup Truck')" (change)="onVehicleTypeChange('Pickup Truck')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Pickup Truck</span>
                  </label>
                </div>
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Emergency Vehicle')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Emergency Vehicle')" (change)="onVehicleTypeChange('Emergency Vehicle')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Emergency Vehicle</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Sedan')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Sedan')" (change)="onVehicleTypeChange('Sedan')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Sedan</span>
                  </label>
                </div>
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Tractor Trailers')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Tractor Trailers')" (change)="onVehicleTypeChange('Tractor Trailers')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Tractor Trailers</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Crossover')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Crossover')" (change)="onVehicleTypeChange('Crossover')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Crossover</span>
                  </label>
                </div>
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isVehicleTypeSelected('Specialty Vehicle')">
                    <input type="checkbox" [checked]="isVehicleTypeSelected('Specialty Vehicle')" (change)="onVehicleTypeChange('Specialty Vehicle')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Specialty Vehicle</span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Contract Duration Section -->
            <div class="filter-section">
              <h4 class="section-title">Contract Duration</h4>
              <div class="checkbox-grid">
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isDurationSelected('6 months')">
                    <input type="checkbox" [checked]="isDurationSelected('6 months')" (change)="onDurationChange('6 months')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">6 Months</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isDurationSelected('12 months')">
                    <input type="checkbox" [checked]="isDurationSelected('12 months')" (change)="onDurationChange('12 months')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">12 Months</span>
                  </label>
                </div>
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isDurationSelected('24 months')">
                    <input type="checkbox" [checked]="isDurationSelected('24 months')" (change)="onDurationChange('24 months')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">24 Months</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isDurationSelected('36 months')">
                    <input type="checkbox" [checked]="isDurationSelected('36 months')" (change)="onDurationChange('36 months')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">36 Months</span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Service Frequency Section -->
            <div class="filter-section">
              <h4 class="section-title">Service Frequency</h4>
              <div class="checkbox-grid">
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isFrequencySelected('Weekly')">
                    <input type="checkbox" [checked]="isFrequencySelected('Weekly')" (change)="onFrequencyChange('Weekly')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Weekly</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isFrequencySelected('Bi-weekly')">
                    <input type="checkbox" [checked]="isFrequencySelected('Bi-weekly')" (change)="onFrequencyChange('Bi-weekly')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Bi-weekly</span>
                  </label>
                </div>
                <div class="checkbox-row">
                  <label class="checkbox-item" [class.checked]="isFrequencySelected('Monthly')">
                    <input type="checkbox" [checked]="isFrequencySelected('Monthly')" (change)="onFrequencyChange('Monthly')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Monthly</span>
                  </label>
                  <label class="checkbox-item" [class.checked]="isFrequencySelected('Twice Weekly')">
                    <input type="checkbox" [checked]="isFrequencySelected('Twice Weekly')" (change)="onFrequencyChange('Twice Weekly')">
                    <span class="checkbox-custom"></span>
                    <span class="checkbox-label">Twice Weekly</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Fixed Footer -->
        <div class="filter-modal-footer">
          <button class="btn btn-tertiary" (click)="onClear()">Clear Filters</button>
          <div class="footer-buttons">
            <button class="btn btn-secondary" (click)="onClose()">Cancel</button>
            <button class="btn btn-primary" (click)="onApply()">Apply Filters</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./fleet-filter-modal.component.scss']
})
export class FleetFilterModalComponent implements OnInit {
  @Input() currentFilter: FleetFilter = {};
  @Output() filterChange = new EventEmitter<FleetFilter>();
  @Output() close = new EventEmitter<void>();

  filterData: FleetFilter = {
    searchTerm: '',
    vehicleTypes: [],
    durations: [],
    frequencies: []
  };

  ngOnInit(): void {
    // Initialize filter data with current filter state
    this.filterData = {
      searchTerm: this.currentFilter.searchTerm || '',
      vehicleTypes: this.currentFilter.vehicleTypes ? [...this.currentFilter.vehicleTypes] : [],
      durations: this.currentFilter.durations ? [...this.currentFilter.durations] : [],
      frequencies: this.currentFilter.frequencies ? [...this.currentFilter.frequencies] : []
    };
  }

  onClose(): void {
    this.close.emit();
  }

  onClear(): void {
    this.filterData = {
      searchTerm: '',
      vehicleTypes: [],
      durations: [],
      frequencies: []
    };
  }

  onApply(): void {
    this.filterChange.emit(this.filterData);
    this.onClose();
  }

  // Vehicle Type Methods
  isVehicleTypeSelected(type: string): boolean {
    return this.filterData.vehicleTypes?.includes(type) || false;
  }

  onVehicleTypeChange(type: string): void {
    if (!this.filterData.vehicleTypes) {
      this.filterData.vehicleTypes = [];
    }
    
    const index = this.filterData.vehicleTypes.indexOf(type);
    if (index > -1) {
      this.filterData.vehicleTypes.splice(index, 1);
    } else {
      this.filterData.vehicleTypes.push(type);
    }
  }

  // Duration Methods
  isDurationSelected(duration: string): boolean {
    return this.filterData.durations?.includes(duration) || false;
  }

  onDurationChange(duration: string): void {
    if (!this.filterData.durations) {
      this.filterData.durations = [];
    }
    
    const index = this.filterData.durations.indexOf(duration);
    if (index > -1) {
      this.filterData.durations.splice(index, 1);
    } else {
      this.filterData.durations.push(duration);
    }
  }

  // Frequency Methods
  isFrequencySelected(frequency: string): boolean {
    return this.filterData.frequencies?.includes(frequency) || false;
  }

  onFrequencyChange(frequency: string): void {
    if (!this.filterData.frequencies) {
      this.filterData.frequencies = [];
    }
    
    const index = this.filterData.frequencies.indexOf(frequency);
    if (index > -1) {
      this.filterData.frequencies.splice(index, 1);
    } else {
      this.filterData.frequencies.push(frequency);
    }
  }
}
