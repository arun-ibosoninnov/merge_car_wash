import { Component, EventEmitter, Output, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PackageService } from '../../../services/package.service';
import { FleetService } from '../../services/fleet.service';
import { LocationService } from '../../../services/location.service';
import { Package, LocationOption } from '../../../shared/types';

export interface AddFleetFormData {
  client: string;
  vehicleType: string;
  pricePerVehicle: number | null;
  package: string;
  duration: string;
  frequency: string;
  vehicleCount: number | null;
  committedWashesPerMonth: number | null;
  avgWashesPerMonth: number | null;
  location: string;
  locationId: string;
}

@Component({
  selector: 'app-add-fleet-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-fleet-modal.component.html',
  styleUrls: ['./add-fleet-modal.component.scss']
})
export class AddFleetModalComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<AddFleetFormData>();

  constructor(
    private packageService: PackageService,
    private fleetService: FleetService,
    private locationService: LocationService
  ) {}

  // Form data signals
  readonly formData = signal<AddFleetFormData>({
    client: '',
    vehicleType: '',
    pricePerVehicle: null,
    package: '',
    duration: '',
    frequency: '',
    vehicleCount: null,
    committedWashesPerMonth: null,
    avgWashesPerMonth: null,
    location: '',
    locationId: ''
  });

  // Package data
  readonly packages = signal<Package[]>([]);
  readonly loadingPackages = signal<boolean>(false);
  readonly creatingFleet = signal<boolean>(false);

  // Location data
  readonly locations = signal<LocationOption[]>([]);
  readonly loadingLocations = signal<boolean>(false);

  // Dropdown options
  readonly vehicleTypes = [
    'SUV',
    'Sedan',
    'Pickup Truck',
    'Box Truck',
    'Bus',
    'Emergency Vehicle',
    'Tractor Trailers',
    'Crossover',
    'Specialty Vehicles'
  ];

  readonly durations = [
    '6 months',
    '12 months',
    '24 months',
    '36 months'
  ];

  readonly frequencies = [
    'Weekly',
    'Bi-weekly',
    'Monthly',
    'Twice Weekly'
  ];

  // Dropdown states
  readonly showVehicleTypeDropdown = signal<boolean>(false);
  readonly showDurationDropdown = signal<boolean>(false);
  readonly showFrequencyDropdown = signal<boolean>(false);
  readonly showPackageDropdown = signal<boolean>(false);
  readonly showLocationDropdown = signal<boolean>(false);

  ngOnInit(): void {
    this.loadPackages();
    this.loadLocations();
  }

  loadPackages(): void {
    this.loadingPackages.set(true);
    this.packageService.getCarWashPackages().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.packages.set(response.data);
        }
        this.loadingPackages.set(false);
      },
      error: (error) => {
        console.error('Error loading packages:', error);
        this.loadingPackages.set(false);
      }
    });
  }

  loadLocations(): void {
    this.loadingLocations.set(true);
    this.locationService.getLocations().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          const locationOptions = response.data
            .filter((location: any) => location.status)
            .map((location: any) => ({
              label: `${location.branch} - ${location.city}`,
              value: location.id
            }));
          this.locations.set(locationOptions);
        }
        this.loadingLocations.set(false);
      },
      error: (error) => {
        console.error('Error loading locations:', error);
        this.loadingLocations.set(false);
      }
    });
  }

  onClose(): void {
    this.close.emit();
  }

  onSave(): void {
    const data = this.formData();
    if (this.isFormValid()) {
      this.save.emit(data);
    }
  }

  isFormValid(): boolean {
    const data = this.formData();
    return !!(
      data.client &&
      data.vehicleType &&
      data.pricePerVehicle && data.pricePerVehicle > 0 &&
      data.package &&
      data.duration &&
      data.frequency &&
      data.vehicleCount && data.vehicleCount > 0 &&
      data.committedWashesPerMonth && data.committedWashesPerMonth > 0 &&
      data.avgWashesPerMonth && data.avgWashesPerMonth > 0 &&
      data.location &&
      data.locationId
    );
  }

  updateFormData(updates: Partial<AddFleetFormData>): void {
    this.formData.update(current => ({ ...current, ...updates }));
  }

  toggleDropdown(dropdownType: 'vehicleType' | 'duration' | 'frequency' | 'package' | 'location'): void {
    switch (dropdownType) {
      case 'vehicleType':
        this.showVehicleTypeDropdown.update(show => !show);
        this.showDurationDropdown.set(false);
        this.showFrequencyDropdown.set(false);
        this.showPackageDropdown.set(false);
        this.showLocationDropdown.set(false);
        break;
      case 'duration':
        this.showDurationDropdown.update(show => !show);
        this.showVehicleTypeDropdown.set(false);
        this.showFrequencyDropdown.set(false);
        this.showPackageDropdown.set(false);
        this.showLocationDropdown.set(false);
        break;
      case 'frequency':
        this.showFrequencyDropdown.update(show => !show);
        this.showVehicleTypeDropdown.set(false);
        this.showDurationDropdown.set(false);
        this.showPackageDropdown.set(false);
        this.showLocationDropdown.set(false);
        break;
      case 'package':
        this.showPackageDropdown.update(show => !show);
        this.showVehicleTypeDropdown.set(false);
        this.showDurationDropdown.set(false);
        this.showFrequencyDropdown.set(false);
        this.showLocationDropdown.set(false);
        break;
      case 'location':
        this.showLocationDropdown.update(show => !show);
        this.showVehicleTypeDropdown.set(false);
        this.showDurationDropdown.set(false);
        this.showFrequencyDropdown.set(false);
        this.showPackageDropdown.set(false);
        break;
    }
  }

  selectOption(dropdownType: 'vehicleType' | 'duration' | 'frequency' | 'package' | 'location', value: string): void {
    if (dropdownType === 'location') {
      // Find the selected location to get both name and ID
      const selectedLocation = this.locations().find(loc => loc.value === value);
      if (selectedLocation) {
        this.updateFormData({ 
          location: selectedLocation.label, 
          locationId: selectedLocation.value 
        });
      }
    } else {
      this.updateFormData({ [dropdownType]: value });
    }
    this.toggleDropdown(dropdownType);
  }
}
