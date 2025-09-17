import { Component, EventEmitter, Input, Output, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { VehicleService } from '../../services/vehicle.service';
import { VehicleData } from '../../shared/types';
import { MessageService } from 'primeng/api';
import { Observable, throwError } from 'rxjs';
import { tap } from 'rxjs/operators';

interface State {
  code: string;
  name: string;
}

export interface VehicleListData {
  selectedState: string;
  licensePlate: string;
  vehicleData: VehicleData | null;
  isVehicleFetched: boolean;
  vehicleId?: string; // Will be set after vehicle creation
}

export interface EditVehicleData {
  id: string;
  licensePlate: string;
  state: string;
  vehicleData: VehicleData;
}

@Component({
  selector: 'app-vehicle-list',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule],
  templateUrl: './vehicle-list.component.html',
  styleUrls: ['./vehicle-list.component.scss']
})
export class VehicleListComponent implements OnChanges {
  @Input() initialData?: VehicleListData;
  @Input() isEditMode: boolean = false;
  @Input() editVehicleData?: EditVehicleData;
  @Output() formDataChange = new EventEmitter<VehicleListData>();
  @Output() formValidityChange = new EventEmitter<boolean>();
  @Output() cancelEdit = new EventEmitter<void>();
  @Output() saveEdit = new EventEmitter<EditVehicleData>();

  selectedState: string = '';
  licensePlate: string = '';
  
  isVehicleFetched: boolean = false;
  isLoading: boolean = false;
  errorMessage: string = '';
  vehicleId: string = '';

  // Vehicle data from API
  vehicleData: VehicleData | null = null;

  constructor(
    private vehicleService: VehicleService, 
    private messageService: MessageService
  ) {
    this.initializeFromData();
  }

  ngOnInit(): void {
    this.initializeFromData();
    this.emitFormData();
  }

  ngOnChanges(): void {
    this.initializeFromData();
    this.emitFormData();
  }

  private initializeFromData(): void {
    if (this.isEditMode && this.editVehicleData) {
      // Initialize with edit data
      this.selectedState = this.editVehicleData.state || '';
      this.licensePlate = this.editVehicleData.licensePlate || '';
      this.vehicleData = this.editVehicleData.vehicleData || null;
      this.isVehicleFetched = true;
      this.vehicleId = this.editVehicleData.id || '';
    } else if (this.initialData) {
      // Initialize with initial data
      this.selectedState = this.initialData.selectedState || '';
      this.licensePlate = this.initialData.licensePlate || '';
      this.vehicleData = this.initialData.vehicleData || null;
      this.isVehicleFetched = this.initialData.isVehicleFetched || false;
      this.vehicleId = this.initialData.vehicleId || '';
    }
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

  get isValid(): boolean {
    return this.isVehicleFetched && this.vehicleData !== null;
  }

  public createVehicleForCustomer(customerId: string): Observable<any> {
    if (!this.vehicleData || !customerId) {
      return throwError(() => new Error('Vehicle data or customer ID missing'));
    }

    const createVehiclePayload = {
      license_plate: this.licensePlate.trim(),
      state: this.selectedState,
      vin: this.vehicleData.vin,
      make: this.vehicleData.make,
      model: this.vehicleData.model,
      year: this.vehicleData.year,
      customer_id: customerId
    };

    return this.vehicleService.createVehicle(createVehiclePayload).pipe(
      tap((response) => {
        if (response.status && response.data?.id) {
          this.vehicleId = response.data.id;
          this.emitFormData();
        }
      })
    );
  }

  onInputChange(): void {
    // Reset vehicle fetched status when input changes
    this.isVehicleFetched = false;
    this.vehicleData = null;
    this.errorMessage = '';
    this.emitFormData();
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
          this.emitFormData();
        } else {
          this.errorMessage = response.message || 'Failed to fetch vehicle data';
          this.isVehicleFetched = false;
          this.emitFormData();
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to fetch vehicle data. Please try again.';
        this.isVehicleFetched = false;
        this.vehicleData = null;
        this.emitFormData();
        this.messageService.add({
          severity: 'error', 
          summary: 'Error', 
          detail: this.errorMessage
        });
      }
    });
  }

  private emitFormData(): void {
    const formData: VehicleListData = {
      selectedState: this.selectedState,
      licensePlate: this.licensePlate,
      vehicleData: this.vehicleData,
      isVehicleFetched: this.isVehicleFetched,
      vehicleId: this.vehicleId
    };

    this.formDataChange.emit(formData);
    this.formValidityChange.emit(this.isValid);
  }

  // Edit mode methods
  onCancelEdit(): void {
    this.cancelEdit.emit();
  }

  onSaveEdit(): void {
    if (!this.isEditMode || !this.editVehicleData || !this.vehicleData) {
      return;
    }

    const updatedData: EditVehicleData = {
      id: this.editVehicleData.id,
      licensePlate: this.licensePlate.trim(),
      state: this.selectedState,
      vehicleData: this.vehicleData
    };

    this.saveEdit.emit(updatedData);
  }

  get canSave(): boolean {
    return this.isEditMode && this.isVehicleFetched && this.vehicleData !== null && 
           this.selectedState.trim() !== '' && this.licensePlate.trim() !== '';
  }
}
