import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TooltipModule } from 'primeng/tooltip';

export interface Vehicle {
  id: string;
  name: string;
  licensePlate: string;
  vin: string;
  isFamilyPlanVehicle: boolean;
}

@Component({
  selector: 'app-vehicle-card',
  standalone: true,
  imports: [CommonModule, TooltipModule],
  templateUrl: './vehicle-card.component.html',
  styleUrls: ['./vehicle-card.component.scss']
})
export class VehicleCardComponent {
  @Input() vehicle: Vehicle = {
    id: '1',
    name: '2022 Porsche 911 GT3 RS',
    licensePlate: '7JKR294',
    vin: 'KNADE123766181505',
    isFamilyPlanVehicle: true
  };

  // When true, show the selection control inside the card (as per family-plan list)
  // Accept alias 'isparentvehiclecrad' to match consumer spelling
  @Input('isparentvehiclecrad') isParentVehicleCard: boolean = false;
  @Input() selectable: boolean = false; // guard to show control
  @Input() selected: boolean = false;
  @Input() selectionName: string = 'vehicleSelection';
  @Input() selectionType: 'radio' | 'checkbox' = 'radio';
  @Input() showFamilyPlanStatus: boolean = true;
  @Input() noCardStyle: boolean = false;
  @Input() totalVehicles: number = 1;

  @Output() editVehicle = new EventEmitter<Vehicle>();
  @Output() deleteVehicle = new EventEmitter<Vehicle>();
  @Output() showDeleteModal = new EventEmitter<Vehicle>();
  @Output() selectionChange = new EventEmitter<boolean>();

  // Touch device detection
  isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

  onEdit() {
    this.editVehicle.emit(this.vehicle);
  }

  onDelete() {
    this.showDeleteModal.emit(this.vehicle);
  }

  onSelectionChange(event: Event) {
    const checked = (event.target as HTMLInputElement)?.checked ?? false;
    this.selectionChange.emit(checked);
  }
}
