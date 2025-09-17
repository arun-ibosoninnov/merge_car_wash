import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VehicleListComponent } from '../vehicle-list/vehicle-list.component';

@Component({
  selector: 'app-customer-information-form',
  templateUrl: './customer-information-form.component.html',
  styleUrls: ['./customer-information-form.component.scss'],
  standalone: true,
  imports: [CommonModule, VehicleListComponent]
})
export class CustomerInformationFormComponent {
  @ViewChild('addVehicleComponent', { static: false }) addVehicleComponent!: VehicleListComponent;
  
  @Output() onContinue = new EventEmitter<void>();
  @Output() createCustomer = new EventEmitter<void>();
  @Output() addNewVehicle = new EventEmitter<void>();
  @Output() vehicleFormDataChange = new EventEmitter<any>();
  @Output() cancelAddVehicle = new EventEmitter<void>();
  @Output() saveNewVehicle = new EventEmitter<VehicleListComponent | null>();
  @Output() onBack = new EventEmitter<void>();
  @Output() onCancel = new EventEmitter<void>();
  
  @Input() title: string = '';
  @Input() requiresValidation: boolean = false;
  @Input() shouldCreateCustomer: boolean = false;
  @Input() hasExistingVehicles: boolean = false;
  @Input() isAddingNewVehicle: boolean = false;
  @Input() currentStep: number = 0;
  @Input() isDisabled: boolean = false;
  
  isFormValid: boolean = false;
  isProcessing: boolean = false;
  step4FormValid: boolean = false;

  Continue(): void {
    if (!this.requiresValidation || this.isFormValid) {
      if (this.shouldCreateCustomer) {
        // Emit event to trigger customer creation
        this.createCustomer.emit();
      } else {
        this.onContinue.emit();
      }
    }
  }

  onFormValidityChange(isValid: boolean): void {
    this.isFormValid = isValid;
    this.step4FormValid = isValid; // Also update step4FormValid for vehicle form
  }

  onCustomerCreated(customerData: any): void {
    // Customer was created successfully, now continue
    this.onContinue.emit();
  }

  onProcessingStateChange(isProcessing: boolean): void {
    this.isProcessing = isProcessing;
  }

  onAddNewVehicle(): void {
    this.addNewVehicle.emit();
  }

  onVehicleFormDataChange(data: any): void {
    this.vehicleFormDataChange.emit(data);
  }

  onCancelAddVehicle(): void {
    this.cancelAddVehicle.emit();
  }

  onSaveNewVehicle(): void {
    // Instead of just emitting, handle the vehicle creation here
    if (this.addVehicleComponent) {
      // You'll need to get the customer ID from the parent component
      // For now, emit the addVehicleComponent reference
      this.saveNewVehicle.emit(this.addVehicleComponent);
    } else {
      this.saveNewVehicle.emit(undefined);
    }
  }

  onBackClick(): void {
    this.onBack.emit();
  }

  onCancelClick(): void {
    this.onCancel.emit();
  }
}
