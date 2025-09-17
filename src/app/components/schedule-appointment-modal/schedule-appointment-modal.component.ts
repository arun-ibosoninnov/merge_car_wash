import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, AfterViewInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CustomerInformationFormComponent } from '../customer-information-form/customer-information-form.component';
import { PackageSelectionComponent } from '../package-selection/package-selection.component';
import { AppointmentFormComponent } from '../appointment-form/appointment-form.component';
import { CustomerInfoComponent } from '../customer-info/customer-info.component';
import { VehicleListComponent, VehicleListData, EditVehicleData } from '../vehicle-list/vehicle-list.component';
import { DeleteVehicleModalComponent } from '../delete-vehicle-modal/delete-vehicle-modal.component';
import { VehicleService } from '../../services/vehicle.service';
import { AppointmentService } from '../../services/appointment.service';
import { MessageService } from 'primeng/api';


@Component({
  selector: 'app-schedule-appointment-modal',
  standalone: true,
  imports: [
    CommonModule, 
    PackageSelectionComponent,
    CustomerInformationFormComponent,
    AppointmentFormComponent,
    CustomerInfoComponent,
    VehicleListComponent,
    DeleteVehicleModalComponent
  ],
  templateUrl: './schedule-appointment-modal.component.html',
  styleUrls: ['./schedule-appointment-modal.component.scss']
})
export class ScheduleAppointmentModalComponent implements AfterViewInit, OnChanges {
  @Input() isVisible: boolean = false;
  @Output() close = new EventEmitter<void>();
  @ViewChild('tabMenu', { static: false }) tabMenu!: ElementRef;
  @ViewChild('customerInfoComponent', { static: false }) customerInfoComponent!: CustomerInfoComponent;
  @ViewChild('appointmentFormComponent', { static: false }) appointmentFormComponent!: AppointmentFormComponent;

  currentStep: number = 1;
  showScrollIndicator: boolean = false;
  isScrolledToEnd: boolean = false;
  step2FormValid: boolean = false;
  step3FormValid: boolean = false;
  step4FormValid: boolean = false;
  customerData: any = null;
  vehicleData: any[] = [];
  isLoadingVehicles: boolean = false;
  selectedVehicleIndex: number = -1;
  selectedVehicle: any = null;
  
  // Edit mode properties
  isEditingVehicle: boolean = false;
  editingVehicleIndex: number = -1;
  editingVehicleData: EditVehicleData | null = null;
  
  // Add new vehicle mode properties
  isAddingNewVehicle: boolean = false;
  
  // Delete vehicle modal properties
  showDeleteModal: boolean = false;
  vehicleToDelete: any = null;
  vehicleToDeleteIndex: number = -1;
  isDeletingVehicle: boolean = false;
  
  // Store form data for persistence
  customerFormData = {
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: ''
  };

  appointmentFormData = {
    location: '',
    staff: '',
    date: null as Date | null,
    duration: ''
  };

  vehicleFormData: VehicleListData = {
    selectedState: '',
    licensePlate: '',
    vehicleData: null,
    isVehicleFetched: false,
    vehicleId: ''
  };

  // Store package data
  selectedPackageId: string = '';
  hasPackages: boolean = true; // Default to true, will be updated by package selection component

  // Store form references
  @ViewChild('vehicleListComponent', { static: false }) vehicleListComponent!: VehicleListComponent;
  @ViewChild('addVehicleComponent', { static: false }) addVehicleComponent!: VehicleListComponent;
  @ViewChild('vehicleDetailsForm', { static: false }) vehicleDetailsForm!: CustomerInformationFormComponent;
  
  // Step completion tracking
  completedSteps: Set<number> = new Set(); // No steps are initially completed
  maxReachedStep: number = 1; // Track the highest step reached

  constructor(
    private vehicleService: VehicleService,
    private appointmentService: AppointmentService,
    private messageService: MessageService
  ) { }

  ngAfterViewInit(): void {
    this.checkScrollability();
    
    // Update form validity if we're on step 4 with vehicles
    if (this.currentStep === 4 && this.vehicleData && this.vehicleData.length > 0) {
      // Use a timeout to ensure the view child is properly initialized
      setTimeout(() => {
        this.updateStep4FormValidity();
      }, 0);
    }
  }

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    // Close modal when clicking on backdrop (overlay)
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  // Check scrollability when modal becomes visible
  ngOnChanges(): void {
    if (this.isVisible) {
      // Reset modal state when opened
      this.resetModalState();
      
      // Delay to ensure modal is fully rendered
      setTimeout(() => {
        this.checkScrollability();
      }, 100);
    }
  }

  // Reset modal state when opened
  private resetModalState(): void {
    this.currentStep = 1;
    this.maxReachedStep = 1;
    this.completedSteps = new Set(); // No steps are initially completed
    
    // Reset form data
    this.selectedPackageId = '';
    this.step2FormValid = false;
    this.step3FormValid = false;
    this.step4FormValid = false;
    this.customerData = null;
    this.vehicleData = [];
    this.selectedVehicleIndex = -1;
    this.selectedVehicle = null;
    
    // Reset form data objects
    this.customerFormData = {
      firstName: '',
      lastName: '',
      phoneNumber: '',
      email: ''
    };

    this.appointmentFormData = {
      location: '',
      staff: '',
      date: null,
      duration: ''
    };

    this.vehicleFormData = {
      selectedState: '',
      licensePlate: '',
      vehicleData: null,
      isVehicleFetched: false,
      vehicleId: ''
    };
  }

  // Navigation methods with proper validation
  goToStep(step: number): void {
    if (this.canProceedToStep(step)) {
      this.currentStep = step;
      
      // Update form validity when navigating to step 4
      if (step === 4) {
        // Use a timeout to ensure the view child is properly initialized
        setTimeout(() => {
          this.updateStep4FormValidity();
        }, 0);
      }
    }
  }

  nextStep(): void {
    if (this.currentStep < 4 && this.isCurrentStepValid()) {
      // Mark current step as completed before moving to next step
      this.markStepCompleted(this.currentStep);
      this.currentStep++;
      this.maxReachedStep = Math.max(this.maxReachedStep, this.currentStep);
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  // Validation methods for tab navigation
  canProceedToStep(step: number): boolean {
    // Always allow access to step 1
    if (step === 1) {
      return true;
    }
    
    // If we're on the last step (step 4), allow access to any step
    if (this.maxReachedStep === 4) {
      return step >= 1 && step <= 4;
    }
    
    // Otherwise, only allow access to completed steps and the next available step
    return step <= this.maxReachedStep;
  }

  // Check if current step is valid before allowing next step
  isCurrentStepValid(): boolean {
    switch (this.currentStep) {
      case 1:
        return !!this.selectedPackageId && this.hasPackages;
      case 2:
        // Check if all required booking fields are filled
        const hasAllFields = !!(this.appointmentFormData.location && 
                               this.appointmentFormData.staff && 
                               this.appointmentFormData.date && 
                               this.appointmentFormData.duration);
        
        // Also check the child component's validation state
        const childComponentValid = this.step2FormValid;
        
        console.log('Step 2 validation - Has all fields:', hasAllFields, 'Child component valid:', childComponentValid);
        console.log('Form data:', this.appointmentFormData);
        
        // Return true if either validation passes (more permissive)
        return hasAllFields || childComponentValid;
      case 3:
        // Check if customer data exists (indicating customer was created successfully)
        const hasCustomerData = !!(this.customerData?.data?.id || this.customerData?.id);
        console.log('Step 3 validation - Has customer data:', hasCustomerData, 'Form valid:', this.step3FormValid);
        return hasCustomerData || this.step3FormValid;
      case 4:
        return this.step4FormValid;
      default:
        return false;
    }
  }

  // State management for completed steps
  markStepCompleted(step: number): void {
    this.completedSteps.add(step);
    // Enable next step when current step is completed
    if (step < 4) {
      this.maxReachedStep = Math.max(this.maxReachedStep, step + 1);
    }
  }

  isStepCompleted(step: number): boolean {
    return this.completedSteps.has(step);
  }

  // Scroll functionality
  checkScrollability(): void {
    if (this.tabMenu && this.tabMenu.nativeElement) {
      const element = this.tabMenu.nativeElement;
      this.showScrollIndicator = element.scrollWidth > element.clientWidth;
      this.updateScrollState();
    }
  }

  updateScrollState(): void {
    if (this.tabMenu && this.tabMenu.nativeElement) {
      const element = this.tabMenu.nativeElement;
      const maxScroll = element.scrollWidth - element.clientWidth;
      this.isScrolledToEnd = element.scrollLeft >= maxScroll - 1; // Small tolerance for floating point
    }
  }

  scrollTabs(): void {
    if (this.tabMenu && this.tabMenu.nativeElement) {
      const element = this.tabMenu.nativeElement;
      const scrollAmount = 150; // Scroll by 150px
      
      if (!this.isScrolledToEnd) {
        element.scrollBy({
          left: scrollAmount,
          behavior: 'smooth'
        });
        
        // Update scroll state after animation
        setTimeout(() => {
          this.updateScrollState();
        }, 300);
      } else {
        // Reset to beginning if at the end
        element.scrollTo({
          left: 0,
          behavior: 'smooth'
        });
        
        setTimeout(() => {
          this.updateScrollState();
        }, 300);
      }
    }
  }

  onScroll(): void {
    this.updateScrollState();
  }

  async onContinue(): Promise<void> {
    if (this.currentStep === 4) {
      // For step 4, handle appointment creation
      this.handleFinalAppointmentCreation();
    } else if (this.currentStep === 2) {
      // For step 2, check availability before proceeding
      const isValid = this.isCurrentStepValid();
      
      if (!isValid) {
        this.messageService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please complete all required fields before proceeding.'
        });
        return;
      }

      // Check availability
      if (this.appointmentFormComponent) {
        const isAvailable = await this.appointmentFormComponent.checkAvailability();
        if (isAvailable) {
          this.nextStep();
          this.goToStep(this.currentStep);
        }
        // If not available, error is already handled in the appointment form component
      } else {
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Unable to check availability. Please try again.'
        });
      }
    } else {
      // For other steps, proceed normally
      const isValid = this.isCurrentStepValid();
      
      // Debug logging
      console.log('Continue clicked - Step:', this.currentStep);
      console.log('Validation result:', isValid);
      console.log('Appointment form data:', this.appointmentFormData);
      console.log('Step 2 form valid:', this.step2FormValid);
      
      if (isValid) {
        this.nextStep();
        this.goToStep(this.currentStep);
      } else {
        // Show validation message
        this.messageService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Please complete all required fields before proceeding.'
        });
      }
    }
  }

  onStep3FormValidityChange(isValid: boolean): void {
    this.step3FormValid = isValid;
  }

  onCustomerFormDataChange(formData: any): void {
    this.customerFormData = { ...formData };
  }

  onStep2FormValidityChange(isValid: boolean): void {
    this.step2FormValid = isValid;
  }

  onAppointmentFormDataChange(formData: any): void {
    this.appointmentFormData = { ...formData };
    console.log('Appointment form data updated:', this.appointmentFormData);
  }

  onCustomerCreated(customerResponse: any): void {
    this.customerData = customerResponse;
    console.log('Customer data received:', customerResponse);
    console.log('Customer data set:', this.customerData);
    
    // Extract customer ID from response
    let customerId: string = '';
    if (customerResponse?.data?.id) {
      customerId = customerResponse.data.id;
    } else if (customerResponse?.id) {
      customerId = customerResponse.id;
    }

    console.log('Extracted customer ID:', customerId);

    if (customerId) {
      this.fetchCustomerVehicles(customerId);
    } else {
      console.error('No customer ID found in response:', customerResponse);
      this.messageService.add({ 
        severity: 'error', 
        summary: 'Error', 
        detail: 'Customer ID not found. Please try again.' 
      });
    }
  }

  fetchCustomerVehicles(customerId: string): void {
    this.isLoadingVehicles = true;
    
    this.vehicleService.getVehiclesByCustomerId(customerId).subscribe({
      next: (response) => {
        this.isLoadingVehicles = false;
        console.log('Vehicles fetched:', response);
        
        if (response.status && response.data) {
          this.vehicleData = response.data;
          
          // Auto-select the first vehicle if available
          if (this.vehicleData.length > 0) {
            this.selectVehicle(0);
          } else {
            // No vehicles available, update form validity
            setTimeout(() => {
              this.updateStep4FormValidity();
            }, 0);
          }
        } else {
          this.vehicleData = [];
          // Update form validity when no vehicles
          setTimeout(() => {
            this.updateStep4FormValidity();
          }, 0);
        }
        
        // Auto-proceed to next step after fetching vehicles
        console.log('About to proceed to next step after fetching vehicles');
        this.proceedToNextStep();
      },
      error: (error) => {
        this.isLoadingVehicles = false;
        console.error('Error fetching vehicles:', error);
        
        // Even if vehicle fetch fails, we can proceed to next step
        this.vehicleData = [];
        // Update form validity when vehicle fetch fails
        setTimeout(() => {
          this.updateStep4FormValidity();
        }, 0);
        
        console.log('About to proceed to next step after vehicle fetch error');
        this.proceedToNextStep();
      }
    });
  }

  proceedToNextStep(): void {
    // Automatically move to next step
    console.log('ProceedToNextStep called - Current step:', this.currentStep);
    console.log('Is current step valid:', this.isCurrentStepValid());
    
    if (this.isCurrentStepValid()) {
      console.log('Moving to next step...');
      this.nextStep();
      this.goToStep(this.currentStep);
    } else {
      console.log('Cannot proceed - step not valid');
    }
  }

  onStep3Continue(): void {
    // This will trigger customer creation through the form
    this.onContinue();
  }

  onCreateCustomer(): void {
    // Use ViewChild reference to trigger customer creation
    if (this.customerInfoComponent) {
      this.customerInfoComponent.createCustomer();
    } else {
      console.error('Customer info component not found');
    }
  }

  onStep4FormValidityChange(isValid: boolean): void {
    this.step4FormValid = isValid;
  }

  onVehicleFormDataChange(formData: VehicleListData): void {
    this.vehicleFormData = { ...formData };
    // Update form validity when vehicle form data changes
    setTimeout(() => {
      this.updateStep4FormValidity();
    }, 0);
  }

  onPackageSelected(packageId: string): void {
    this.selectedPackageId = packageId;
  }

  onHasPackagesChange(hasPackages: boolean): void {
    this.hasPackages = hasPackages;
  }

  private async handleFinalAppointmentCreation(): Promise<void> {
    try {
      // Check if we have all required data
      if (!this.validateAllStepsForAppointment()) {
        return;
      }

      // If vehicle doesn't have an ID, create it first
      if (!this.vehicleFormData.vehicleId && this.vehicleFormData.isVehicleFetched) {
        await this.createVehicleFirst();
      }

      // Create the appointment
      await this.createAppointment();
      
    } catch (error) {
      console.error('Error creating appointment:', error);
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Failed to create appointment. Please try again.'
      });
    }
  }

  private validateAllStepsForAppointment(): boolean {
    // Debug logging to see what values we have
    console.log('Validation Debug:', {
      step2FormValid: this.step2FormValid,
      appointmentFormData: this.appointmentFormData,
      location: this.appointmentFormData.location,
      staff: this.appointmentFormData.staff,
      date: this.appointmentFormData.date,
      duration: this.appointmentFormData.duration
    });

    // Validate step 2 (booking details)
    // All fields are required: location, staff, date, duration
    if ( !this.appointmentFormData.location || 
        !this.appointmentFormData.staff || !this.appointmentFormData.date || 
        !this.appointmentFormData.duration) {
      this.messageService.add({
        severity: 'error',
        summary: 'Missing Data',
        detail: 'Please complete all booking details (location, staff, date & time, and duration are required).'
      });
      return false;
    }

    // Validate step 3 (customer)
    if (!this.customerData?.data?.id && !this.customerData?.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Missing Data',
        detail: 'Please create a customer first.'
      });
      return false;
    }

    // Validate step 4 (vehicle)
    if (!this.validateStep4()) {
      this.messageService.add({
        severity: 'error',
        summary: 'Missing Data',
        detail: this.vehicleData && this.vehicleData.length > 0 
          ? 'Please select a vehicle from the list.' 
          : 'Please fetch vehicle details first.'
      });
      return false;
    }

    return true;
  }

  private async createVehicleFirst(): Promise<void> {
    const customerId = this.getCustomerId();
    if (!customerId) {
      throw new Error('Customer ID not found');
    }

    return new Promise((resolve, reject) => {
      if (this.vehicleListComponent) {
        this.vehicleListComponent.createVehicleForCustomer(customerId).subscribe({
          next: (response) => {
            if (response.status && response.data?.id) {
              this.vehicleFormData.vehicleId = response.data.id;
              resolve();
            } else {
              reject(new Error('Failed to create vehicle'));
            }
          },
          error: (error) => {
            reject(error);
          }
        });
      } else {
        reject(new Error('Vehicle component not found'));
      }
    });
  }

  private getCustomerId(): string {
    if (this.customerData?.data?.id) {
      return this.customerData.data.id;
    } else if (this.customerData?.customer?.id) {
      return this.customerData.customer.id;
    } else if (this.customerData?.id) {
      return this.customerData.id;
    }
    return '';
  }

  private async createAppointment(): Promise<void> {
    const appointmentPayload = this.buildAppointmentPayload();
    
    return new Promise((resolve, reject) => {
      this.appointmentService.createAppointment(appointmentPayload).subscribe({
        next: (response) => {
          if (response.status) {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Appointment created successfully!'
            });
            this.onClose(); // Close the modal
            resolve();
          } else {
            reject(new Error(response.message || 'Failed to create appointment'));
          }
        },
        error: (error) => {
          reject(error);
        }
      });
    });
  }

  private buildAppointmentPayload(): any {
    // Convert appointment date to ISO string
    const appointmentTime = this.appointmentFormData.date 
      ? this.appointmentFormData.date.toISOString() 
      : new Date().toISOString();

    // Use selected vehicle ID if available, otherwise use form vehicle ID
    const vehicleId = this.selectedVehicle?.id || this.vehicleFormData.vehicleId;

    const payload = {
      employee_id: this.appointmentFormData.staff, // Required staff ID
      customer_id: this.getCustomerId(),
      vehicle_id: vehicleId,
      package_id: this.selectedPackageId,
      location_id: this.appointmentFormData.location,
      appointment_time: appointmentTime,
      source: "web",
      duration: this.appointmentFormData.duration // Required duration
    };

    console.log('Appointment Payload:', payload);
    return payload;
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
    
    // Update step 4 form validity based on vehicle selection
    this.updateStep4FormValidity();
    
    console.log('Selected vehicle:', this.selectedVehicle);
  }

  // Method to update step 4 form validity
  private updateStep4FormValidity(): void {
    let isValid = false;
    
    if (this.vehicleData && this.vehicleData.length > 0) {
      // When vehicles are available, check if one is selected
      isValid = this.selectedVehicleIndex >= 0 && this.selectedVehicle !== null;
    } else {
      // When no vehicles available, use existing vehicle form validation
      isValid = this.vehicleFormData.isVehicleFetched;
    }
    
    this.step4FormValid = isValid;
    this.onStep4FormValidityChange(isValid);
    
    // Directly notify the vehicle details form component
    if (this.vehicleDetailsForm) {
      this.vehicleDetailsForm.onFormValidityChange(isValid);
    }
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
    this.vehicleToDelete = vehicle;
    this.vehicleToDeleteIndex = index;
    this.showDeleteModal = true;
  }

  onDeleteModalClose(): void {
    this.showDeleteModal = false;
    this.vehicleToDelete = null;
    this.vehicleToDeleteIndex = -1;
    this.isDeletingVehicle = false;
  }

  onDeleteModalConfirm(vehicle: any): void {
    if (!vehicle || !vehicle.id) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Vehicle ID is missing. Cannot delete vehicle.'
      });
      this.onDeleteModalClose();
      return;
    }

    this.isDeletingVehicle = true;

    this.vehicleService.deleteVehicle(vehicle.id).subscribe({
      next: (response) => {
        this.isDeletingVehicle = false;
        
        if (response.status) {
          // Remove the vehicle from the local list
          if (this.vehicleData && this.vehicleToDeleteIndex >= 0) {
            this.vehicleData.splice(this.vehicleToDeleteIndex, 1);
            
            // Update selected vehicle if it was the deleted one
            if (this.selectedVehicleIndex === this.vehicleToDeleteIndex) {
              this.selectedVehicleIndex = -1;
              this.selectedVehicle = null;
            } else if (this.selectedVehicleIndex > this.vehicleToDeleteIndex) {
              // Adjust the selected index if it was after the deleted vehicle
              this.selectedVehicleIndex--;
            }
          }

          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Vehicle deleted successfully!'
          });

          this.onDeleteModalClose();
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Delete Failed',
            detail: response.message || 'Failed to delete vehicle. Please try again.'
          });
        }
      },
      error: (error) => {
        this.isDeletingVehicle = false;
        console.error('Error deleting vehicle:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'An error occurred while deleting the vehicle. Please try again.'
        });
      }
    });
  }

  // Override validation for step 4 when vehicles are available
  private validateStep4(): boolean {
    if (this.vehicleData && this.vehicleData.length > 0) {
      // When vehicles are available, just check if one is selected
      return this.selectedVehicleIndex >= 0 && this.selectedVehicle !== null;
    } else {
      // When no vehicles available, use existing vehicle form validation
      return this.vehicleFormData.isVehicleFetched;
    }
  }

  // Edit mode handlers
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
          const customerId = this.getCustomerId();
          if (customerId) {
            this.fetchCustomerVehicles(customerId);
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

  onSaveNewVehicle(vehicleComponent?: VehicleListComponent | null): void {
    const customerId = this.getCustomerId();
    if (!customerId) {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Customer ID not found. Please ensure customer is created first.'
      });
      return;
    }

    // Use the passed vehicle component or try to get it from the form
    const vehicleComponentToUse = vehicleComponent || this.addVehicleComponent;
    
    console.log('Creating vehicle for customer:', customerId, vehicleComponentToUse);
    if (vehicleComponentToUse) {
      vehicleComponentToUse.createVehicleForCustomer(customerId).subscribe({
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
            this.fetchCustomerVehicles(customerId);
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Creation Failed',
              detail: response.message || 'Failed to add vehicle. Please try again.'
            });
          }
        },
        error: (error) => {
          console.error('Error creating vehicle:', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'An error occurred while creating the vehicle. Please try again.'
          });
        }
      });
    } else {
      this.messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'Vehicle form component not found. Please try again.'
      });
    }
  }

}
