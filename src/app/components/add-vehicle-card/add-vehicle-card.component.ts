import { Component, EventEmitter, Input, Output, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { VehicleService, CreateVehiclePayload, UpdateVehiclePayload } from '../../services/vehicle.service';
import { VehicleData } from '../../shared/types';
import { MessageService } from 'primeng/api';

interface State {
  code: string;
  name: string;
}



@Component({
  selector: 'app-add-vehicle-card',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule],
  templateUrl: './add-vehicle-card.component.html',
  styleUrls: ['./add-vehicle-card.component.scss']
})
export class AddVehicleCardComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Input() customerId: string = '';
  @Input() editMode: boolean = false;
  @Input() vehicleToEdit: any = null;
 
  @Output() cardClosed = new EventEmitter<void>();
  @Output() vehicleAdded = new EventEmitter<any>();
  @Output() vehicleUpdated = new EventEmitter<any>();

  selectedState: string = '';
  licensePlate: string = '';
 
  isVehicleFetched: boolean = false;
  isLoading: boolean = false;
  isSaving: boolean = false;
  errorMessage: string = '';
  saveErrorMessage: string = '';

  // Vehicle data from API
  vehicleData: VehicleData | null = null;

  constructor(private vehicleService: VehicleService, private messageService: MessageService) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Initialize form when vehicle data changes for edit mode
    if (changes['vehicleToEdit'] || changes['editMode']) {
      if (this.editMode && this.vehicleToEdit) {
        this.initializeEditMode();
      } else if (!this.editMode) {
        this.resetForm();
      }
    }
  }

  private initializeEditMode(): void {
    if (!this.vehicleToEdit) return;

    // Extract state from license plate or set default
    // Assuming the state might be embedded in vehicle data or we need to extract it
    this.selectedState = this.extractStateFromVehicle(this.vehicleToEdit);
    this.licensePlate = this.vehicleToEdit.licensePlate || '';
    
    // Mark as fetched and populate vehicle data
    this.isVehicleFetched = true;
    this.vehicleData = {
      status: 'success',
      vin: this.vehicleToEdit.vin || '',
      year: this.extractYearFromName(this.vehicleToEdit.name) || new Date().getFullYear(),
      make: this.extractMakeFromName(this.vehicleToEdit.name) || '',
      model: this.extractModelFromName(this.vehicleToEdit.name) || '',
      state: this.vehicleToEdit.state || '',
      plate: this.licensePlate,
      _utc: '',
      last_updated: '',
      cached: ''
    };
    
    this.errorMessage = '';
    this.saveErrorMessage = '';
  }

  private extractStateFromVehicle(vehicle: any): string {
    // Try to extract state from vehicle data
    // This might come from API response or be stored in vehicle object
    return vehicle.state || vehicle.licensePlateState || '';
  }

  private extractYearFromName(name: string): number | null {
    if (!name) return null;
    const yearMatch = name.match(/\b(19|20)\d{2}\b/);
    return yearMatch ? parseInt(yearMatch[0]) : null;
  }

  private extractMakeFromName(name: string): string {
    if (!name) return '';
    const parts = name.split(' ');
    // Skip year if it's the first part
    const firstPart = parts[0];
    if (/^\d{4}$/.test(firstPart)) {
      return parts[1] || '';
    }
    return firstPart || '';
  }

  private extractModelFromName(name: string): string {
    if (!name) return '';
    const parts = name.split(' ');
    // Skip year and make
    if (/^\d{4}$/.test(parts[0])) {
      return parts.slice(2).join(' ') || '';
    }
    return parts.slice(1).join(' ') || '';
  }

 

  // US States data
  states: State[] = [
    { code: 'AL', name: 'Alabama' },
    { code: 'AK', name: 'Alaska' },
    { code: 'AZ', name: 'Arizona' },
    { code: 'AR', name: 'Arkansas' },
    { code: 'CA', name: 'California' },
    { code: 'CO', name: 'Colorado' },
    { code: 'CT', name: 'Connecticut' },
    { code: 'DE', name: 'Delaware' },
    { code: 'FL', name: 'Florida' },
    { code: 'GA', name: 'Georgia' },
    { code: 'HI', name: 'Hawaii' },
    { code: 'ID', name: 'Idaho' },
    { code: 'IL', name: 'Illinois' },
    { code: 'IN', name: 'Indiana' },
    { code: 'IA', name: 'Iowa' },
    { code: 'KS', name: 'Kansas' },
    { code: 'KY', name: 'Kentucky' },
    { code: 'LA', name: 'Louisiana' },
    { code: 'ME', name: 'Maine' },
    { code: 'MD', name: 'Maryland' },
    { code: 'MA', name: 'Massachusetts' },
    { code: 'MI', name: 'Michigan' },
    { code: 'MN', name: 'Minnesota' },
    { code: 'MS', name: 'Mississippi' },
    { code: 'MO', name: 'Missouri' },
    { code: 'MT', name: 'Montana' },
    { code: 'NE', name: 'Nebraska' },
    { code: 'NV', name: 'Nevada' },
    { code: 'NH', name: 'New Hampshire' },
    { code: 'NJ', name: 'New Jersey' },
    { code: 'NM', name: 'New Mexico' },
    { code: 'NY', name: 'New York' },
    { code: 'NC', name: 'North Carolina' },
    { code: 'ND', name: 'North Dakota' },
    { code: 'OH', name: 'Ohio' },
    { code: 'OK', name: 'Oklahoma' },
    { code: 'OR', name: 'Oregon' },
    { code: 'PA', name: 'Pennsylvania' },
    { code: 'RI', name: 'Rhode Island' },
    { code: 'SC', name: 'South Carolina' },
    { code: 'SD', name: 'South Dakota' },
    { code: 'TN', name: 'Tennessee' },
    { code: 'TX', name: 'Texas' },
    { code: 'UT', name: 'Utah' },
    { code: 'VT', name: 'Vermont' },
    { code: 'VA', name: 'Virginia' },
    { code: 'WA', name: 'Washington' },
    { code: 'WV', name: 'West Virginia' },
    { code: 'WI', name: 'Wisconsin' },
    { code: 'WY', name: 'Wyoming' }
  ];

  get canFetch(): boolean {
    return this.selectedState.trim() !== '' && this.licensePlate.trim() !== '';
  }

  get canSave(): boolean {
    const hasRequiredFields = this.isVehicleFetched && 
                              this.selectedState.trim() !== '' && 
                              this.licensePlate.trim() !== '';
    
    // For edit mode, we don't need customerId validation
    if (this.editMode) {
      return hasRequiredFields && !this.isSaving;
    }
    
    // For add mode, we need customerId
    return hasRequiredFields && this.customerId.trim() !== '' && !this.isSaving;
  }

  onInputChange(): void {
    // Reset vehicle fetched status when input changes
    // In edit mode, allow re-fetching if license plate or state changes
    this.isVehicleFetched = false;
    this.vehicleData = null;
    this.errorMessage = '';
    this.saveErrorMessage = '';
  }

  onFetchVehicle(): void {
    if (!this.canFetch || this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.vehicleData = null;

    const payload = {
      license_plate: this.licensePlate.trim(),
      state: this.selectedState
    };

    this.vehicleService.getVehicleData(payload).subscribe({
      next: (response) => {
        this.isLoading = false;
        if (response.status && response.data) {
          this.vehicleData = response.data;
          this.isVehicleFetched = true;
          this.errorMessage = '';
        } else {
          this.errorMessage = response.message || 'Failed to fetch vehicle data';
          this.isVehicleFetched = false;
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to fetch vehicle data. Please try again.';
        this.isVehicleFetched = false;
        this.vehicleData = null;
        this.messageService.add({severity:'error', summary: 'Error', detail: this.errorMessage});
      }
    });
  }

 
  

  onSave(): void {
    if (!this.canSave || !this.vehicleData) {
      return;
    }

    this.isSaving = true;
    this.saveErrorMessage = '';

    if (this.editMode) {
      this.updateVehicle();
    } else {
      this.createVehicle();
    }
  }

  private createVehicle(): void {
    const createVehiclePayload: CreateVehiclePayload = {
      license_plate: this.licensePlate.trim(),
      state: this.selectedState,
      vin: this.vehicleData!.vin,
      make: this.vehicleData!.make,
      model: this.vehicleData!.model,
      year: this.vehicleData!.year,
      customer_id: this.customerId
    };

    this.vehicleService.createVehicle(createVehiclePayload).subscribe({
      next: (response) => {
        this.isSaving = false;
        if (response.status) {
          // Emit the created vehicle data
          this.vehicleAdded.emit({
            ...this.vehicleData,
            license_plate: this.licensePlate.trim(),
            state: this.selectedState,
            customer_id: this.customerId
          });
          
          // Reset form and close
          this.resetForm();
          this.cardClosed.emit();
          
          this.messageService.add({
            severity: 'success',
            summary: 'Vehicle Added',
            detail: 'Vehicle has been added successfully.'
          });
        } else {
          this.saveErrorMessage = response.message || 'Failed to save vehicle';
          this.messageService.add({severity:'error', summary: 'Error', detail: this.saveErrorMessage});
        }
      },
      error: (error) => {
        this.isSaving = false;
        this.saveErrorMessage = error.error?.message || 'Failed to save vehicle. Please try again.';
        console.error('Error saving vehicle:', error);
      }
    });
  }

  private updateVehicle(): void {
    if (!this.vehicleToEdit?.id) {
      this.saveErrorMessage = 'Vehicle ID is missing for update';
      this.isSaving = false;
      return;
    }

    const updateVehiclePayload: UpdateVehiclePayload = {
      license_plate: this.licensePlate.trim(),
      state: this.selectedState,
      vin: this.vehicleData!.vin,
      make: this.vehicleData!.make,
      model: this.vehicleData!.model,
      year: this.vehicleData!.year
    };

    this.vehicleService.updateVehicle(this.vehicleToEdit.id, updateVehiclePayload).subscribe({
      next: (response) => {
        this.isSaving = false;
        if (response.status) {
          // Emit the updated vehicle data
          this.vehicleUpdated.emit({
            ...this.vehicleToEdit,
            name: `${this.vehicleData!.year} ${this.vehicleData!.make} ${this.vehicleData!.model}`,
            licensePlate: this.licensePlate.trim(),
            vin: this.vehicleData!.vin,
            state: this.selectedState
          });
          
          // Reset form and close
          this.resetForm();
          this.cardClosed.emit();
          
          this.messageService.add({
            severity: 'success',
            summary: 'Vehicle details updated',
            detail: 'Your changes have been saved..'
          });
        } else {
          this.saveErrorMessage = response.message || 'Failed to update vehicle';
          this.messageService.add({severity:'error', summary: 'Error', detail: this.saveErrorMessage});
        }
      },
      error: (error) => {
        this.isSaving = false;
        this.saveErrorMessage = error.error?.message || 'Failed to update vehicle. Please try again.';
        console.error('Error updating vehicle:', error);
      }
    });
  }

  onCancel(): void {
    this.resetForm();
    this.cardClosed.emit();
  }

  private resetForm(): void {
    this.selectedState = '';
    this.licensePlate = '';
   
    this.isVehicleFetched = false;
    this.isLoading = false;
    this.isSaving = false;
    this.errorMessage = '';
    this.saveErrorMessage = '';
    this.vehicleData = null;
  }
} 