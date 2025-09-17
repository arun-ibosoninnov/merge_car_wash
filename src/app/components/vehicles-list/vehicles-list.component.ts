import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Vehicle, VehicleCardComponent } from '../vehicle-card/vehicle-card.component';
import { AddVehicleCardComponent } from '../add-vehicle-card/add-vehicle-card.component';
import { DeleteVehicleModalComponent } from '../delete-vehicle-modal/delete-vehicle-modal.component';
import { Customer } from '../customer-table/customer-table.component';
import { VehicleService } from '../../services/vehicle.service';
import { MessageService } from 'primeng/api';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-vehicles-list',
  standalone: true,
  imports: [CommonModule, VehicleCardComponent, AddVehicleCardComponent, DeleteVehicleModalComponent],
  templateUrl: './vehicles-list.component.html',
  styleUrls: ['./vehicles-list.component.scss']
})
export class VehiclesListComponent implements OnInit, OnDestroy {
  @Input() customer: Customer | null = null;
  vehicles: Vehicle[] = [];
  loading: boolean = false;
  error: string | null = null;
  
  private destroy$ = new Subject<void>();
  showAddVehicleCard: boolean = false;
  editMode: boolean = false;
  vehicleToEdit: Vehicle | null = null;
  
  // Delete modal state
  showDeleteModal: boolean = false;
  vehicleToDelete: Vehicle | null = null;
  isDeleting: boolean = false;

  constructor(
    private vehicleService: VehicleService,
    private messageService: MessageService
  ) {}

  ngOnInit() {
    this.loadVehicles();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadVehicles() {
    if (!this.customer?.id) {
      return;
    }

    this.loading = true;
    this.error = null;

    this.vehicleService.getVehiclesByCustomerId(this.customer.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.loading = false;
          if (response.status && response.data) {
            // Transform API response to match Vehicle interface
            this.vehicles = response.data.map(vehicle => ({
              id: vehicle.id || '',
              name: `${vehicle.year || ''} ${vehicle.make || ''} ${vehicle.model || ''}`.trim() || 'Unknown Vehicle',
              licensePlate: vehicle.license_plate || vehicle.licensePlate || '',
              vin: vehicle.vin || '',
              isFamilyPlanVehicle: vehicle.isFamilyPlanVehicle || false,
              state: vehicle.state || ''
            }));
          } else {
            this.vehicles = [];
          }
        },
        error: (error) => {
          this.loading = false;
          this.error = 'Failed to load vehicles. Please try again.';
          console.error('Error loading vehicles:', error);
        }
      });
  }

  onAddVehicle() {
    this.editMode = false;
    this.vehicleToEdit = null;
    this.showAddVehicleCard = true;
  }

  onVehicleAdded(vehicle: any) {
    // Reload vehicles from API after adding a new one
    this.loadVehicles();
    console.log('Vehicle added, reloading list');
  }

  onVehicleUpdated(vehicle: any) {
    // Update the vehicle in the local list
    const index = this.vehicles.findIndex(v => v.id === vehicle.id);
    if (index !== -1) {
      this.vehicles[index] = { ...this.vehicles[index], ...vehicle };
    }
    console.log('Vehicle updated, list refreshed');
  }

  onCardClosed() {
    this.showAddVehicleCard = false;
    this.editMode = false;
    this.vehicleToEdit = null;
  }

  onEditVehicle(vehicle: Vehicle) {
    // Set edit mode and show the add vehicle card with existing data
    this.editMode = true;
    this.vehicleToEdit = vehicle;
    this.showAddVehicleCard = true;
    console.log('Edit vehicle:', vehicle);
  }

  onDeleteVehicle(vehicle: Vehicle) {
    // Handle delete vehicle action
    console.log('Delete vehicle:', vehicle);
  }

  onShowDeleteModal(vehicle: Vehicle) {
    this.vehicleToDelete = vehicle;
    this.showDeleteModal = true;
  }

  onCloseDeleteModal() {
    this.showDeleteModal = false;
    this.vehicleToDelete = null;
    this.isDeleting = false;
  }

  onConfirmDelete(vehicle: Vehicle) {
    if (!vehicle.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Vehicle ID is missing.'
      });
      return;
    }

    this.isDeleting = true;

    this.vehicleService.deleteVehicle(vehicle.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          if (response.status) {
            this.messageService.add({
              severity: 'success',
              summary: 'Vehicle deleted!',
              detail: `The vehicle has been removed from the customer’s profile.`
            });
            
            // Remove vehicle from local list
            this.vehicles = this.vehicles.filter(v => v.id !== vehicle.id);
            
            // Close modal
            this.onCloseDeleteModal();
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Delete Failed',
              detail: response.message || 'Failed to delete the vehicle. Please try again.'
            });
            this.isDeleting = false;
          }
        },
        error: (error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Delete Failed',
            detail: error.error?.message || 'An error occurred while deleting the vehicle. Please try again.'
          });
          this.isDeleting = false;
        }
      });
  }
}
