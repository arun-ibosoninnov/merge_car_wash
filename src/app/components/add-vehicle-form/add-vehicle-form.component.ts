import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { VehicleService } from '../../services/vehicle.service';
import { MessageService } from 'primeng/api';

export interface VehicleFormData {
  state: string;
  licensePlate: string;
}

export interface VehicleData {
  status: string;
  vin: string;
  year: number;
  make: string;
  model: string;
  state: string;
  plate: string;
  _utc: string;
  last_updated: string;
  cached: string;
}

interface State {
  code: string;
  name: string;
}

@Component({
  selector: 'app-add-vehicle-form',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule],
  templateUrl: './add-vehicle-form.component.html',
  styleUrl: './add-vehicle-form.component.scss'
})
export class AddVehicleFormComponent {
  @Input() vehicleForm: VehicleFormData = { state: '', licensePlate: '' };
  @Input() vehicleData: VehicleData | null = null;
  @Input() vehicleErrorMessage: string = '';
  @Input() isLoadingVehicle: boolean = false;
  @Input() showBookingCheckbox: boolean = true;
  @Input() isBookingChecked: boolean = true;
  @Input() isBookingDisabled: boolean = false;
  @Input() isRadioButton: boolean = false;
  @Input() headerText: string = 'Add Vehicle';
  @Input() showHeader: boolean = true;

  @Output() vehicleFormChange = new EventEmitter<VehicleFormData>();
  @Output() vehicleDataChange = new EventEmitter<VehicleData | null>();
  @Output() vehicleErrorMessageChange = new EventEmitter<string>();
  @Output() isLoadingVehicleChange = new EventEmitter<boolean>();
  @Output() bookingChange = new EventEmitter<boolean>();

  private vehicleService = inject(VehicleService);
  private messageService = inject(MessageService);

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

  get canFetchVehicle(): boolean {
    return !!(this.vehicleForm.state && this.vehicleForm.licensePlate?.trim());
  }

  onFormChange(): void {
    this.vehicleFormChange.emit(this.vehicleForm);
  }

  onFetchVehicleDetails(): void {
    if (!this.canFetchVehicle || this.isLoadingVehicle) {
      return;
    }

    this.isLoadingVehicleChange.emit(true);
    this.vehicleErrorMessageChange.emit('');
    this.vehicleDataChange.emit(null);

    const payload = {
      license_plate: this.vehicleForm.licensePlate.trim(),
      state: this.vehicleForm.state
    };

    this.vehicleService.getVehicleData(payload).subscribe({
      next: (response) => {
        this.isLoadingVehicleChange.emit(false);
        if (response.status && response.data) {
          this.vehicleDataChange.emit(response.data);
          this.vehicleErrorMessageChange.emit('');
        } else {
          this.vehicleErrorMessageChange.emit(response.message || 'Failed to fetch vehicle data');
        }
      },
      error: (error) => {
        this.isLoadingVehicleChange.emit(false);
        const errorMessage = error.error?.message || 'Failed to fetch vehicle data. Please try again.';
        this.vehicleErrorMessageChange.emit(errorMessage);
        this.vehicleDataChange.emit(null);
        this.messageService.add({severity:'error', summary: 'Error', detail: errorMessage});
      }
    });
  }

  onBookingChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.bookingChange.emit(target.checked);
  }
}
