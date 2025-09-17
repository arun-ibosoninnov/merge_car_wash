import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Appointment, UpdateAppointmentPayload } from '../../models/appointment.model';
import { TagModule } from 'primeng/tag';
import { CustomerInformationFormComponent } from '../customer-information-form/customer-information-form.component';
import { AppointmentEditFormComponent } from '../appointment-edit-form/appointment-edit-form.component';
import { VehicleListComponent, VehicleListData, EditVehicleData } from '../vehicle-list/vehicle-list.component';
import { AddVehicleCardComponent } from '../add-vehicle-card/add-vehicle-card.component';
import { VehicleService } from '../../services/vehicle.service';
import { AppointmentService } from '../../services/appointment.service';
import { MessageService } from 'primeng/api';
import { CustomerInformationComponent } from '../customer-information/customer-information.component';


@Component({
  selector: 'app-appointment-details-modal',
  standalone: true,
  imports: [CommonModule, TagModule, CustomerInformationFormComponent, AppointmentEditFormComponent, VehicleListComponent, AddVehicleCardComponent, CustomerInformationComponent],
  templateUrl: './appointment-details-modal.component.html',
  styleUrls: ['./appointment-details-modal.component.scss']
})
export class AppointmentDetailsModalComponent implements OnChanges {
  @Input() appointment: Appointment | null = null;
  @Input() isVisible: boolean = false;
  @Output() close = new EventEmitter<void>();

  activeTab: string = 'booking';
  isEditing: boolean = false;

  // Vehicle-related properties
  vehicleData: any[] = [];
  isLoadingVehicles: boolean = false;
  selectedVehicleIndex: number = -1;
  selectedVehicle: any = null;
  isSelectingVehicle: boolean = false;
  
  // Computed property to check if vehicle selection has changed
  get hasVehicleSelectionChanged(): boolean {
    if (!this.appointment || !this.selectedVehicle) {
      return false;
    }
    return this.selectedVehicle.id !== this.appointment.vehicle_id;
  }
  
  // Edit mode properties
  isEditingVehicle: boolean = false;
  showEditingVehicle: boolean = false;
  editingVehicleIndex: number = -1;
  editingVehicleData: EditVehicleData | null = null;
  
  // Add new vehicle mode properties
  isAddingNewVehicle: boolean = false;
  
  // Store form data for persistence
  vehicleFormData: VehicleListData = {
    selectedState: '',
    licensePlate: '',
    vehicleData: null,
    isVehicleFetched: false,
    vehicleId: ''
  };

  // Store form references
  @ViewChild('vehicleEditComponent', { static: false }) vehicleEditComponent!: VehicleListComponent;
  @ViewChild('addVehicleComponent', { static: false }) addVehicleComponent!: VehicleListComponent;
  @ViewChild('addVehicleCardComponent', { static: false }) addVehicleCardComponent!: AddVehicleCardComponent;
  @ViewChild('vehicleDetailsForm', { static: false }) vehicleDetailsForm!: CustomerInformationFormComponent;

  constructor(
    private vehicleService: VehicleService,
    private appointmentService: AppointmentService,
    private messageService: MessageService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && this.isVisible) {
      // Reset to the default tab whenever the modal is opened
      this.activeTab = 'booking';
      this.isEditing = false;
    }
    
    // Initialize vehicle data when appointment changes
    if (changes['appointment'] && this.appointment) {
      this.initializeVehicleData();
    }
  }

  onClose() {
    this.close.emit();
  }

  onBackdropClick(event: Event) {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  onEdit() {
    this.isEditing = true;
  }

  onCancelAppointmentEdit() {
    this.isEditing = false;
  }

  onSaveAppointmentEdit(updatePayload: UpdateAppointmentPayload): void {
    if (!this.appointment) return;

    // The updatePayload is already in the correct format from the edit form

    // Call the appointment service to update the appointment
    this.appointmentService.updateAppointment(this.appointment.id, updatePayload).subscribe({
      next: (response) => {
        if (response.status) {
          // Update the local appointment data with the response data
          if (response.data) {
            this.appointment = {
              ...this.appointment,
              ...response.data
            };
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Appointment updated successfully!'
          });

          // Exit edit mode
          this.isEditing = false;
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Update Failed',
            detail: response.message || 'Failed to update appointment. Please try again.'
          });
        }
      },
      error: (error) => {
        console.error('Error updating appointment:', error);
        
        let errorMessage = 'Failed to update appointment. Please try again.';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.messageService.add({
          severity: 'error',
          summary: 'Update Failed',
          detail: errorMessage
        });
      }
    });
  }

  selectTab(tabName: string) {
    this.activeTab = tabName;
  }

  formatDuration(duration: { minutes?: number; hours?: number }): string {
    if (!duration) {
      return 'N/A';
    }
    
    // If minutes is defined, use the existing logic
    if (duration.minutes !== undefined && typeof duration.minutes === 'number') {
      const hours = Math.floor(duration.minutes / 60);
      const minutes = duration.minutes % 60;
      
      let result = '';
      if (hours > 0) {
        result += `${hours} hour${hours > 1 ? 's' : ''} `;
      }
      if (minutes > 0) {
        result += `${minutes} minute${minutes > 1 ? 's' : ''}`;
      }
      return result.trim();
    }
    
    // If hours is defined, use hours
    if (duration.hours !== undefined && typeof duration.hours === 'number') {
      return `${duration.hours} hour${duration.hours > 1 ? 's' : ''}`;
    }
    
    return 'N/A';
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' | 'primary' {
    switch (status) {
      case 'completed':
        return 'success';
      case 'confirmed':
        return 'info';
      case 'pending':
        return 'warning';
      case 'canceled':
        return 'danger';
      default:
        return 'primary';
    }
  }

  getStatusLabel(status: string): string {
    if (!status) return '';
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  // Vehicle initialization method
  private initializeVehicleData(): void {
    if (this.appointment && this.appointment.customer_id) {
      this.fetchCustomerVehicles(this.appointment.customer_id);
    }
  }

  // Fetch customer vehicles
  fetchCustomerVehicles(customerId: string): void {
    this.isLoadingVehicles = true;
    this.vehicleService.getVehiclesByCustomerId(customerId).subscribe({
      next: (response) => {
        this.isLoadingVehicles = false;
        console.log('Vehicles fetched:', response);
        
        if (response.status && response.data) {
          this.vehicleData = response.data;
          
          // If there's only one vehicle, automatically enter edit mode
          if (this.vehicleData.length === 1) {
            this.editVehicle(this.vehicleData[0], 0);
          } else if (this.vehicleData.length > 0) {
            // Auto-select the first vehicle if available (appointment model doesn't have vehicle_id)
            const vehicleIndex = this.vehicleData.findIndex(
              v => v.id === this.appointment?.vehicle_id
            );
            if (vehicleIndex !== -1) {
              this.selectedVehicleIndex = vehicleIndex;
              this.selectedVehicle = this.vehicleData[vehicleIndex];
            }
          }
        } else {
          this.vehicleData = [];
        }
      },
      error: (error) => {
        this.isLoadingVehicles = false;
        console.error('Error fetching vehicles:', error);
        this.vehicleData = [];
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to fetch vehicle data.'
        });
      }
    });
  }

  // Vehicle selection methods
  selectVehicle(index: number): void {
    // Allow deselection if clicking the same vehicle
    if (this.selectedVehicleIndex === index) {
      this.selectedVehicleIndex = -1;
      this.selectedVehicle = null;
    } else {
      this.selectedVehicleIndex = index;
      this.selectedVehicle = this.vehicleData[index];
    }
    
    console.log('Selected vehicle:', this.selectedVehicle);
  }

  editVehicle(vehicle: any, index: number): void {
    console.log('Edit vehicle:', vehicle);
    
    // Prepare edit data structure
    this.editingVehicleData = {
      id: vehicle.id,
      licensePlate: vehicle.license_plate || vehicle.licensePlate || '',
      state: vehicle.state || '',
      vehicleData: {
        status: vehicle.status || 'active',
        vin: vehicle.vin || '',
        year: vehicle.year || 0,
        make: vehicle.make || '',
        model: vehicle.model || '',
        state: vehicle.state || '',
        plate: vehicle.license_plate || vehicle.licensePlate || '',
        _utc: vehicle._utc || new Date().toISOString(),
        last_updated: vehicle.last_updated || new Date().toISOString(),
        cached: vehicle.cached || 'false'
      }
    };
    
    this.editingVehicleIndex = index;
    this.isEditingVehicle = true;
  }

  deleteVehicle(vehicle: any, index: number): void {
    // TODO: Implement delete vehicle functionality
    console.log('Delete vehicle:', vehicle);
    this.messageService.add({
      severity: 'info',
      summary: 'Feature Coming Soon',
      detail: 'Vehicle deletion feature will be available soon.'
    });
  }

  // Vehicle edit mode handlers
  onCancelEdit(): void {
    this.isEditingVehicle = false;
    this.editingVehicleIndex = -1;
    this.editingVehicleData = null;
  }

  onSaveEdit(updatedData: EditVehicleData): void {
    if (!this.editingVehicleData || this.editingVehicleIndex < 0) {
      return;
    }

    // Check if we have a vehicle ID to update
    if (!updatedData.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Vehicle ID is missing. Cannot update vehicle.'
      });
      return;
    }

    // Map EditVehicleData to UpdateVehiclePayload format
    const updatePayload = {
      license_plate: updatedData.licensePlate,
      state: updatedData.state,
      vin: updatedData.vehicleData.vin,
      make: updatedData.vehicleData.make,
      model: updatedData.vehicleData.model,
      year: updatedData.vehicleData.year
    };

    console.log('Updating vehicle with payload:', updatePayload);

    // Call the vehicle service to update the vehicle
    this.vehicleService.updateVehicle(updatedData.id, updatePayload).subscribe({
      next: (response) => {
        console.log('Vehicle update response:', response);
        
        if (response.status) {
          // Update the vehicle in the local list
          if (this.vehicleData && this.vehicleData[this.editingVehicleIndex]) {
            this.vehicleData[this.editingVehicleIndex] = {
              ...this.vehicleData[this.editingVehicleIndex],
              license_plate: updatedData.licensePlate,
              state: updatedData.state,
              vin: updatedData.vehicleData.vin,
              make: updatedData.vehicleData.make,
              model: updatedData.vehicleData.model,
              year: updatedData.vehicleData.year
            };

            // If this was the selected vehicle, update the selection
            if (this.selectedVehicleIndex === this.editingVehicleIndex) {
              this.selectedVehicle = this.vehicleData[this.editingVehicleIndex];
            }
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Vehicle updated successfully!'
          });

          // Exit edit mode
          this.onCancelEdit();

          // Optionally refresh the vehicle list to ensure we have the latest data
          if (this.appointment && this.appointment.customer_id) {
            this.fetchCustomerVehicles(this.appointment.customer_id);
          }
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Update Failed',
            detail: response.message || 'Failed to update vehicle. Please try again.'
          });
        }
      },
      error: (error) => {
        console.error('Error updating vehicle:', error);
        
        let errorMessage = 'Failed to update vehicle. Please try again.';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.messageService.add({
          severity: 'error',
          summary: 'Update Failed',
          detail: errorMessage
        });
      }
    });
  }

  // Add new vehicle functionality
  onAddNewVehicle(): void {
    console.log('Add new vehicle clicked');
    this.isAddingNewVehicle = true;
    this.isEditingVehicle = false;
    this.editingVehicleData = null;
    this.editingVehicleIndex = -1;
  }

  onCancelAddVehicle(): void {
    this.isAddingNewVehicle = false;
  }

  onVehicleAdded(vehicle: any): void {
    // Add the new vehicle to the vehicle list
    this.vehicleData.push(vehicle);
    
    // Auto-select the new vehicle
    this.selectVehicle(this.vehicleData.length - 1);
    
    // Exit add mode
    this.isAddingNewVehicle = false;
    
    // Refresh the vehicle list to ensure consistency
    if (this.appointment?.customer_id) {
      this.fetchCustomerVehicles(this.appointment.customer_id);
    }
  }

  onVehicleCardClosed(): void {
    this.isAddingNewVehicle = false;
  }

  onSaveNewVehicle(): void {
    if (!this.appointment || !this.appointment.customer_id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Customer ID not found. Please ensure appointment data is loaded.'
      });
      return;
    }

    // Create vehicle using the add vehicle component
    if (this.addVehicleComponent) {
      this.addVehicleComponent.createVehicleForCustomer(this.appointment.customer_id).subscribe({
        next: (response) => {
          if (response.status && response.data) {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Vehicle added successfully!'
            });

            // Add the new vehicle to the vehicle list
            this.vehicleData.push(response.data);
            
            // Auto-select the new vehicle
            this.selectVehicle(this.vehicleData.length - 1);
            
            // Exit add mode
            this.isAddingNewVehicle = false;
            
            // Refresh the vehicle list to ensure consistency
            if (this.appointment?.customer_id) {
              this.fetchCustomerVehicles(this.appointment.customer_id);
            }
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Creation Failed',
              detail: response.message || 'Failed to add vehicle. Please try again.'
            });
          }
        },
        error: (error) => {
          console.error('Error adding vehicle:', error);
          
          let errorMessage = 'Failed to add vehicle. Please try again.';
          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          }

          this.messageService.add({
            severity: 'error',
            summary: 'Creation Failed',
            detail: errorMessage
          });
        }
      });
    } else {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Vehicle component not found. Please try again.'
      });
    }
  }

  onVehicleFormDataChange(formData: VehicleListData): void {
    this.vehicleFormData = { ...formData };
  }

  // Handle "Select Vehicle" button click
  onSelectVehicle(): void {
    if (!this.appointment) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Appointment data not found.'
      });
      return;
    }

    if (this.selectedVehicleIndex === -1 || !this.selectedVehicle) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Please select a vehicle first.'
      });
      return;
    }

    // Set loading state
    this.isSelectingVehicle = true;

    // Prepare the update payload
    const updatePayload: UpdateAppointmentPayload = {
      appointment_status: this.appointment.appointment_status,
      employee_id: this.appointment.employee_id,
      customer_id: this.appointment.customer_id,
      vehicle_id: this.selectedVehicle.id,
      package_id: this.appointment.package_id,
      location_id: this.appointment.location_id,
      appointment_time: this.appointment.appointment_time,
      source: this.appointment.source,
      duration: this.appointment.duration.minutes !== undefined 
        ? `${this.appointment.duration.minutes} minutes`
        : `${this.appointment.duration.hours || 0} hours`
    };

    console.log('Updating appointment with vehicle:', updatePayload);

    // Call the appointment service to update the appointment
    this.appointmentService.updateAppointment(this.appointment.id, updatePayload).subscribe({
      next: (response) => {
        this.isSelectingVehicle = false;
        
        if (response.status) {
          // Update the local appointment data with the response data
          if (response.data) {
            this.appointment = {
              ...this.appointment,
              ...response.data
            };
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Vehicle selected and appointment updated successfully!'
          });

          // Close the modal or navigate to next step
          this.onClose();
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Update Failed',
            detail: response.message || 'Failed to update appointment. Please try again.'
          });
        }
      },
      error: (error) => {
        this.isSelectingVehicle = false;
        console.error('Error updating appointment with vehicle:', error);
        
        let errorMessage = 'Failed to update appointment. Please try again.';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.message) {
          errorMessage = error.message;
        }

        this.messageService.add({
          severity: 'error',
          summary: 'Update Failed',
          detail: errorMessage
        });
      }
    });
  }

  // Navigation methods for the form steps
  onContinue(): void {
    // Handle continue action - this would typically move to the next step
    // or complete the current action
    console.log('Continue action triggered');
  }

  previousStep(): void {
    // Handle going back to previous step
    console.log('Previous step action triggered');
  }
}
