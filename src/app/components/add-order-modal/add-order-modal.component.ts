import { Component, EventEmitter, Input, Output, AfterViewInit, ViewChild, ElementRef, HostListener, OnChanges, SimpleChanges, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PackageCardComponent, PackageCardOption } from '../package-card/package-card.component';
import { SelectModule } from 'primeng/select';
import { PaymentSuccessModalComponent } from '../payment-success-modal/payment-success-modal.component';
import { VehicleService } from '../../services/vehicle.service';
import { VehicleData } from '../../shared/types';
import { MessageService } from 'primeng/api';
import { PackageService } from '../../services/package.service';
import { Package } from '../../shared/types';
import { CustomInputComponent, ValidationRule } from '../custom-input/custom-input.component';

import { StripeService, PaymentIntentResponse, PaymentResult } from '../../services/stripe.service';
import { AddVehicleFormComponent, VehicleFormData } from '../add-vehicle-form/add-vehicle-form.component';
import { OrderCreationService, CreateOrderPayload, CreateOrderResponse } from '../../services/order-creation.service';
import { CustomerService, CustomerData } from '../../services/customer.service';
import { DuplicateCustomerModalComponent, DuplicateCustomerData } from '../duplicate-customer-modal/duplicate-customer-modal.component';

import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

type WashOptionType = 'single' | 'monthly';

type WashTierOption = PackageCardOption & { type: WashOptionType; family_plan?: boolean };

interface WashTier {
  id: string;
  name: string;
  features: string[];
  options: WashTierOption[];
}

interface FamilyVehicleSlot {
  id: number;
  state: string;
  licensePlate: string;
  vehicleData: VehicleData | null;
  isLoading: boolean;
  errorMessage: string;
  bookForWash: boolean;
}

@Component({
  selector: 'app-add-order-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, PackageCardComponent, SelectModule, PaymentSuccessModalComponent, CustomInputComponent, AddVehicleFormComponent, DuplicateCustomerModalComponent],
  templateUrl: './add-order-modal.component.html',
  styleUrls: ['./add-order-modal.component.scss']
})
export class AddOrderModalComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  @Input() isOpen: boolean = false;
  private previousIsOpen: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() continue = new EventEmitter<{ tierId: string; optionId: string }>();

  private destroy$ = new Subject<void>();

  constructor(
    private vehicleService: VehicleService,
    private messageService: MessageService,
    private packageService: PackageService,
    private stripeService: StripeService,
    private orderCreationService: OrderCreationService,
    private customerService: CustomerService,
    private cdr: ChangeDetectorRef
  ) {}

  // Step handling (wizard). For now only step 1 is implemented visually.
  activeStep: number = 1;
  stepTabs = [
    { id: 'select-car', label: 'Select Car Wash' },
    { id: 'customer-info', label: 'Customer Info' },
    { id: 'vehicle-details', label: 'Vehicle Details' },
    { id: 'payment', label: 'Payment' }
  ];
  activeTabId: string = 'select-car';
  canScrollLeft: boolean = false;
  canScrollRight: boolean = false;

  @ViewChild('tabListContainer') tabListContainerRef?: ElementRef<HTMLDivElement>;

  washTiers: WashTier[] = [];
  isLoadingPackages: boolean = false;

  selectedTierId: string = '';
  selectedOptionId: string = '';

  // Customer info form state
  customerForm = {
    firstName: '',
    lastName: '',
    phone: '',
    email: ''
  };

  // Customer validation properties
  isCheckingCustomer: boolean = false;
  isCreatingCustomer: boolean = false;
  customerValidationError: string = '';
  isDuplicateModalOpen: boolean = false;
  existingCustomer: DuplicateCustomerData | null = null;
  pendingCustomerData: CustomerData | null = null;

  // Validation rules for customer form
  firstNameValidation: ValidationRule[] = [
    { type: 'required', message: 'First Name is required' }
  ];

  phoneValidation: ValidationRule[] = [
    { type: 'required', message: 'Phone Number is required' },
    { type: 'pattern', value: /^(\+1\s?)?(\([0-9]{3}\)|[0-9]{3})[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}$/, message: 'Please enter a valid US phone number' }
  ];

  emailValidation: ValidationRule[] = [
    { type: 'required', message: 'Email is required' },
    { type: 'email', message: 'Please enter a valid email address' }
  ];

  licensePlateValidation: ValidationRule[] = [
    { type: 'required', message: 'License Plate Number is required' },
    { type: 'minLength', value: 3, message: 'License Plate Number must be at least 3 characters' }
  ];

  get isCustomerFormValid(): boolean {
    const emailValid = /.+@.+\..+/.test((this.customerForm.email || '').trim());
    const phonePattern = /^(\+1\s?)?(\([0-9]{3}\)|[0-9]{3})[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}$/;
    const phoneValid = phonePattern.test((this.customerForm.phone || '').trim());
    const firstNameValid = (this.customerForm.firstName || '').trim().length > 0;
    const lastNameValid = (this.customerForm.lastName || '').trim().length > 0;
    
    console.log('🔍 Customer form validation:', {
      firstName: this.customerForm.firstName?.trim(),
      lastName: this.customerForm.lastName?.trim(),
      email: this.customerForm.email?.trim(),
      phone: this.customerForm.phone?.trim(),
      firstNameValid,
      lastNameValid,
      emailValid,
      phoneValid
    });
    
    return (
      firstNameValid &&
      lastNameValid &&
      phoneValid &&
      emailValid
    );
  }

  // Vehicle details form state
  states: Array<{ name: string; code: string }> = [
    { name: 'Select State', code: '' },
    { name: 'Alabama', code: 'AL' },
    { name: 'Alaska', code: 'AK' },
    { name: 'Arizona', code: 'AZ' },
    { name: 'Arkansas', code: 'AR' },
    { name: 'California', code: 'CA' },
    { name: 'Colorado', code: 'CO' },
    { name: 'Connecticut', code: 'CT' },
    { name: 'Delaware', code: 'DE' },
    { name: 'Florida', code: 'FL' },
    { name: 'Georgia', code: 'GA' },
    { name: 'Hawaii', code: 'HI' },
    { name: 'Idaho', code: 'ID' },
    { name: 'Illinois', code: 'IL' },
    { name: 'Indiana', code: 'IN' },
    { name: 'Iowa', code: 'IA' },
    { name: 'Kansas', code: 'KS' },
    { name: 'Kentucky', code: 'KY' },
    { name: 'Louisiana', code: 'LA' },
    { name: 'Maine', code: 'ME' },
    { name: 'Maryland', code: 'MD' },
    { name: 'Massachusetts', code: 'MA' },
    { name: 'Michigan', code: 'MI' },
    { name: 'Minnesota', code: 'MN' },
    { name: 'Mississippi', code: 'MS' },
    { name: 'Missouri', code: 'MO' },
    { name: 'Montana', code: 'MT' },
    { name: 'Nebraska', code: 'NE' },
    { name: 'Nevada', code: 'NV' },
    { name: 'New Hampshire', code: 'NH' },
    { name: 'New Jersey', code: 'NJ' },
    { name: 'New Mexico', code: 'NM' },
    { name: 'New York', code: 'NY' },
    { name: 'North Carolina', code: 'NC' },
    { name: 'North Dakota', code: 'ND' },
    { name: 'Ohio', code: 'OH' },
    { name: 'Oklahoma', code: 'OK' },
    { name: 'Oregon', code: 'OR' },
    { name: 'Pennsylvania', code: 'PA' },
    { name: 'Rhode Island', code: 'RI' },
    { name: 'South Carolina', code: 'SC' },
    { name: 'South Dakota', code: 'SD' },
    { name: 'Tennessee', code: 'TN' },
    { name: 'Texas', code: 'TX' },
    { name: 'Utah', code: 'UT' },
    { name: 'Vermont', code: 'VT' },
    { name: 'Virginia', code: 'VA' },
    { name: 'Washington', code: 'WA' },
    { name: 'West Virginia', code: 'WV' },
    { name: 'Wisconsin', code: 'WI' },
    { name: 'Wyoming', code: 'WY' }
  ];

  vehicleForm = {
    state: '',
    licensePlate: ''
  };

  // Vehicle properties
  vehicleData: VehicleData | null = null;
  isLoadingVehicle: boolean = false;
  vehicleErrorMessage: string = '';

  // Add Vehicle Card properties
  showAddVehicleCard: boolean = false;
  editMode: boolean = false;
  vehicleToEdit: any = null;
  isNewCustomer: boolean = true; // Default to true for new customers
  customerId: string = ''; // Will be set when customer is created
  
      // Vehicle management
    vehicles: any[] = [];
    maxVehicles: number = 4;
    
    // Family plan vehicle slots
    familyVehicleSlots: FamilyVehicleSlot[] = [];

  // Family plan vehicle count management
  familyPlanVehicleCount: number = 1;
  availableVehicleCounts: number[] = [1, 2, 3, 4]; // Based on package limits
  
  // Family plan toggle state (independent of package option)
  isFamilyPlanEnabled: boolean = false;

  paymentForm = {
    method: 'card' as 'card' | 'link',
    phoneNumber: '',
    cardNumber: '',
    expiration: '',
    cvc: ''
  };

  isStripeLoading = true;

  showPaymentSuccess: boolean = false;

  // Order creation properties
  isCreatingOrder: boolean = false;
  orderCreationError: string = '';

  // Stripe payment properties
  isProcessingPayment: boolean = false;
  paymentIntentResponse: PaymentIntentResponse | null = null;
  stripeCardElement: any = null;
  isCardComplete: boolean = false;

  get isVehicleFormValid(): boolean {
    if (this.isSelectedPackageFamilyPlan) {
      // For family plans, validate that at least one vehicle is added and selected for booking
      const hasVehicles = this.familyVehicleSlots.length > 0;
      const hasValidVehicles = this.familyVehicleSlots.some(slot => 
        slot.vehicleData && slot.bookForWash
      );
      return hasVehicles && hasValidVehicles;
    } else {
      // For single vehicle plans, validate single form
      return !!this.vehicleData;
    }
  }

  get canFetchVehicle(): boolean {
    return this.vehicleForm.state.trim() !== '' && this.vehicleForm.licensePlate.trim() !== '';
  }

  get canAddMoreVehicles(): boolean {
    // Allow up to 4 vehicles for family plans
    return this.familyVehicleSlots.length < 4;
  }

  get totalVehicleCount(): number {
    // Count vehicles in family vehicle slots
    return this.familyVehicleSlots.length;
  }

  // Get the selected package option to check if it's a family plan
  get selectedPackageOption(): WashTierOption | null {
    if (!this.selectedTierId || !this.selectedOptionId) return null;
    
    const selectedTier = this.washTiers.find(tier => tier.id === this.selectedTierId);
    if (!selectedTier) return null;
    
    return selectedTier.options.find(option => option.id === this.selectedOptionId) || null;
  }

  // Check if the selected package is a family plan
  get isSelectedPackageFamilyPlan(): boolean {
    return this.isFamilyPlanEnabled || this.selectedPackageOption?.family_plan === true;
  }

  selectPaymentMethod(method: 'card' | 'link'): void {
    this.paymentForm.method = method;
    
    // Initialize Stripe when card payment is selected and payment tab is active
    if (method === 'card' && this.activeTabId === 'payment' && !this.isCreatingOrder) {
      // Clear any existing Stripe elements first
      if (this.stripeCardElement) {
        try {
          this.stripeCardElement.destroy();
          this.stripeCardElement = null;
        } catch (error) {
          console.log('Error destroying previous Stripe element:', error);
        }
      }
      
      setTimeout(() => {
        this.initializeStripePayment();
      }, 100);
    }
  }

  isPaymentFormValid(): boolean {
    if (this.paymentForm.method === 'card') {
      console.log('🔍 Payment validation - Card method selected');
      
      // Check if Stripe element is loaded and payment intent is ready
      if (!this.stripeCardElement || !this.paymentIntentResponse?.clientSecret) {
        console.log('❌ Payment validation failed - Stripe not ready:', {
          hasStripeElement: !!this.stripeCardElement,
          hasPaymentIntent: !!this.paymentIntentResponse?.clientSecret
        });
        return false;
      }

      // Use Stripe's built-in completion status if available
      if (this.isCardComplete) {
        console.log('✅ Payment validation passed - Stripe card complete');
        return true;
      }

      // Fallback: Check if card fields are filled by inspecting the Stripe element
      const cardContainer = document.getElementById('card-element');
      if (!cardContainer) {
        console.log('❌ Payment validation failed - No card container found');
        return false;
      }

      // Check for Stripe card input fields and their values
      const cardInputs = cardContainer.querySelectorAll('input');
      console.log('🔍 Found card inputs:', cardInputs.length);
      
      if (cardInputs.length === 0) {
        // Check if Stripe is using iframes
        const iframes = cardContainer.querySelectorAll('iframe');
        console.log('🔍 Found iframes:', iframes.length);
        
        if (iframes.length > 0) {
          // Try to access iframe content
          const iframe = iframes[0] as HTMLIFrameElement;
          try {
            const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
            if (iframeDoc) {
              const iframeInputs = iframeDoc.querySelectorAll('input');
              console.log('🔍 Found iframe inputs:', iframeInputs.length);
              
              // Check if any iframe input has a value
              let hasAnyValue = false;
              iframeInputs.forEach(input => {
                const value = (input as HTMLInputElement).value?.trim();
                if (value && value.length > 0) {
                  hasAnyValue = true;
                  console.log('✅ Found iframe input with value:', value.substring(0, 4) + '...');
                }
              });
              
              if (hasAnyValue) {
                console.log('✅ Payment validation passed - Iframe inputs have values');
                return true;
              }
            }
          } catch (error) {
            console.log('⚠️ Could not access iframe content due to CORS');
          }
        }
        
        console.log('❌ Payment validation failed - No inputs found');
      return false;
      }

      // Check if all required card fields have values
      let hasCardNumber = false;
      let hasExpiry = false;
      let hasCVC = false;

      cardInputs.forEach((input, index) => {
        const value = input.value?.trim();
        const placeholder = input.placeholder?.toLowerCase() || '';
        const name = input.name?.toLowerCase() || '';
        const type = input.type?.toLowerCase() || '';
        
        console.log(`🔍 Input ${index}:`, { value: value?.substring(0, 4) + '...', placeholder, name, type });
        
        // Check by placeholder text
        if (placeholder.includes('card') || placeholder.includes('number') || name.includes('cardnumber')) {
          hasCardNumber = value.length >= 13; // At least 13 digits for card number
          console.log('✅ Card number field found:', hasCardNumber);
        } else if (placeholder.includes('expiry') || placeholder.includes('mm/yy') || placeholder.includes('mm/yyyy') || name.includes('expiry')) {
          hasExpiry = value.length >= 4; // At least MM/YY format
          console.log('✅ Expiry field found:', hasExpiry);
        } else if (placeholder.includes('cvc') || placeholder.includes('cvv') || name.includes('cvc') || name.includes('cvv')) {
          hasCVC = value.length >= 3; // At least 3 digits for CVC
          console.log('✅ CVC field found:', hasCVC);
        }
        
        // Also check by input type or other attributes
        if (type === 'tel' && !hasCardNumber && !hasExpiry && !hasCVC) {
          // This might be a card number field
          hasCardNumber = value.length >= 13;
          console.log('✅ Tel input treated as card number:', hasCardNumber);
        }
      });

      const isValid = hasCardNumber && hasExpiry && hasCVC;
      console.log('🔍 Payment validation result:', { hasCardNumber, hasExpiry, hasCVC, isValid });
      
      // If the above validation fails, try a broader search for card inputs
      if (!isValid) {
        console.log('🔍 Trying broader card input search...');
        
        // Search for any input fields that might be card-related
        const allInputs = document.querySelectorAll('input');
        let foundCardInputs = 0;
        let foundCardValues = 0;
        
        allInputs.forEach(input => {
          const value = input.value?.trim();
          const placeholder = input.placeholder?.toLowerCase() || '';
          const name = input.name?.toLowerCase() || '';
          const id = input.id?.toLowerCase() || '';
          
          // Check if this looks like a card-related input
          if (placeholder.includes('card') || placeholder.includes('number') || 
              placeholder.includes('expiry') || placeholder.includes('cvc') || placeholder.includes('cvv') ||
              name.includes('card') || name.includes('number') || name.includes('expiry') || name.includes('cvc') ||
              id.includes('card') || id.includes('number') || id.includes('expiry') || id.includes('cvc')) {
            foundCardInputs++;
            if (value && value.length > 0) {
              foundCardValues++;
              console.log('✅ Found card-related input with value:', { placeholder, name, id, value: value.substring(0, 4) + '...' });
            }
          }
        });
        
        console.log('🔍 Broader search results:', { foundCardInputs, foundCardValues });
        
        // If we found card inputs and they have values, consider it valid
        if (foundCardInputs > 0 && foundCardValues >= 3) {
          console.log('✅ Payment validation passed - Found card inputs with values');
          return true;
        }
      }
      
      return isValid;
    } else {
      const phoneValid = (this.paymentForm.phoneNumber || '').trim() !== '';
      console.log('🔍 Payment validation - Phone method:', phoneValid);
      return phoneValid;
    }
  }

  onPaymentSuccessClose(): void {
    this.showPaymentSuccess = false;
    // Close the entire add order modal
    this.close.emit();
  }

  /**
   * Create order when payment tab is opened
   */
  createOrder(): void {
    if (this.isCreatingOrder) return;

    this.isCreatingOrder = true;
    this.orderCreationError = '';

    // Prepare order payload from all completed tabs
    const payload = this.prepareOrderPayload();

    // Validate payload
    const validation = this.orderCreationService.validateOrderPayload(payload);
    if (!validation.isValid) {
      this.orderCreationError = validation.errors.join(', ');
      this.isCreatingOrder = false;
      this.messageService.add({
        severity: 'error',
        summary: 'Order Creation Error',
        detail: this.orderCreationError
      });
      return;
    }

    // Create order
    this.orderCreationService.createOrder(payload).subscribe({
      next: (response: CreateOrderResponse) => {
        this.isCreatingOrder = false;
        if (response.status && response.data) {
          console.log('✅ Order created successfully:', response.data);
          // Store order data for payment processing
          this.storeOrderData(response.data);
          
          // Show success message
          this.messageService.add({
            severity: 'success',
            summary: 'Order Created',
            detail: `Order ${response.data.order.order_id} created successfully!`
          });
          
          // Initialize Stripe after order creation if card payment is selected
          if (this.paymentForm.method === 'card') {
            setTimeout(() => {
              this.initializeStripePayment();
            }, 500); // Small delay to ensure DOM is ready
          }
        } else {
          this.orderCreationError = response.message || 'Failed to create order';
          this.messageService.add({
            severity: 'error',
            summary: 'Order Creation Error',
            detail: this.orderCreationError
          });
        }
      },
      error: (error) => {
        this.isCreatingOrder = false;
        
        // Log detailed error information
        console.error('❌ Order Creation Error:', {
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message,
          url: error.url
        });
        
        // Provide more specific error messages
        let errorMessage = 'Failed to create order. Please try again.';
        
        if (error.status === 500) {
          errorMessage = 'Server error occurred. Please try again later.';
        } else if (error.status === 401) {
          errorMessage = 'Authentication failed. Please login again.';
        } else if (error.status === 400) {
          errorMessage = error.error?.message || 'Invalid request data. Please check your information.';
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        }
        
        this.orderCreationError = errorMessage;
        this.messageService.add({
          severity: 'error',
          summary: 'Order Creation Error',
          detail: this.orderCreationError
        });
      }
    });
  }

  /**
   * Prepare order payload from all completed tabs
   */
  private prepareOrderPayload(): CreateOrderPayload {
    // Get selected package
    const selectedOption = this.selectedPackageOption;
    if (!selectedOption) {
      throw new Error('No package selected');
    }

    // Use real customer ID if available, otherwise fallback to default
    const customerId = this.customerId || 'df396889-5904-4ab3-9774-85f9c6bc9411';
    const locationId = 'b4367c76-1888-47a7-8eef-3edabaa18941';
    const vehicleId = '2db1e91c-c766-4891-9d02-95f0ee44d305';
    
    // Clean package ID - remove the '-single' or '-monthly' suffix
    const packageId = selectedOption.id.split('-').slice(0, -1).join('-');

    // Determine wash type
    const washType = this.orderCreationService.getWashType(selectedOption.type || 'single');

    // Get appointment time (you may need to get this from user's selection)
    const appointmentTime = this.getAppointmentTime();

    const payload = {
      customer_id: customerId,
      package_id: packageId,
      location_id: locationId,
      vehicle_id: vehicleId,
      wash_type: washType,
      voucher_code: 'SUMMER50', // Use the exact voucher code from successful call
      appointment_time: appointmentTime,
      source: 'web' as const
    };

    // Log the prepared payload for debugging
    console.log('📦 Prepared Order Payload:', payload);
    console.log('📋 Selected Package Option:', selectedOption);
    console.log('👤 Customer Form Data:', this.customerForm);
    console.log('🚗 Vehicle Data:', this.vehicleData);
    console.log('👨‍👩‍👧‍👦 Family Vehicle Slots:', this.familyVehicleSlots);

    return payload;
  }

  /**
   * Store order data for payment processing
   */
  private storeOrderData(orderData: any): void {
    // Store order data in component or service for payment processing
    // This could be used by Stripe service or other payment methods
    console.log('Order data stored for payment:', orderData);
  }

  // Note: Using exact IDs from successful API call instead of generating them
  // In a real implementation, you would:
  // 1. Create customer via API and get customer_id
  // 2. Create vehicle via API and get vehicle_id  
  // 3. Get location_id from user's location selection
  // 4. Get package_id from package selection (without suffix)

  /**
   * Get appointment time from user's selection or default to current time + 1 hour
   */
  private getAppointmentTime(): string {
    // Use the exact format from your successful API call
    // In a real implementation, you would get this from user's appointment selection
    const appointmentDate = new Date();
    appointmentDate.setHours(appointmentDate.getHours() + 1); // 1 hour from now
    return appointmentDate.toISOString();
  }

  /**
   * Get voucher code from user's input
   */
  private getVoucherCode(): string | undefined {
    // For now, return undefined (no voucher)
    // In a real implementation, you would get this from user's voucher input field
    return undefined;
  }

  onResendLink(): void {
    // Here you would typically make an API call to resend the payment link
    console.log('Resending payment link to:', this.paymentForm.phoneNumber || 'No phone number');
    // The timer will restart automatically in the PaymentSuccessModalComponent
  }



  // Vehicle methods
  onVehicleInputChange(): void {
    if (this.vehicleErrorMessage) {
      this.vehicleErrorMessage = '';
    }
  }

  // Payment form validation trigger
  onPaymentInputChange(): void {
    // This method is called when payment form inputs change
    // Trigger change detection to update the checkout button state
    // The validation will be checked automatically by the template
    console.log('🔄 Payment input changed - triggering validation');
    setTimeout(() => {
      // Force change detection to update the checkout button
      this.cdr.detectChanges();
      
      // Log current validation state
      const isValid = this.isPaymentFormValid();
      console.log('🔍 Current payment validation state:', isValid);
    }, 100);
  }

  // Debug method to check payment validation
  debugPaymentValidation(): void {
    console.log('🔍 Debugging payment validation...');
    console.log('Payment method:', this.paymentForm.method);
    console.log('Stripe element:', !!this.stripeCardElement);
    console.log('Payment intent:', !!this.paymentIntentResponse?.clientSecret);
    console.log('Card complete:', this.isCardComplete);
    console.log('Validation result:', this.isPaymentFormValid());
  }

  onFetchVehicle(): void {
    if (!this.canFetchVehicle) return;

    this.isLoadingVehicle = true;
    this.vehicleErrorMessage = '';

    const payload = {
      license_plate: (this.vehicleForm.licensePlate || '').trim(),
      state: this.vehicleForm.state
    };

    this.vehicleService.getVehicleData(payload).subscribe({
      next: (response) => {
        this.isLoadingVehicle = false;
        if (response.status && response.data) {
          this.vehicleData = response.data;
          console.log('Vehicle fetched:', this.vehicleData);
        } else {
          const errorMessage = response.message || 'Failed to fetch vehicle data';
          this.vehicleErrorMessage = errorMessage;
          this.vehicleData = null;
        }
      },
      error: (error) => {
        this.isLoadingVehicle = false;
        const errorMessage = error.error?.message || 'Failed to fetch vehicle data. Please try again.';
        this.vehicleErrorMessage = errorMessage;
        this.vehicleData = null;
        this.messageService.add({
          severity: 'error', 
          summary: 'Error', 
          detail: errorMessage
        });
      }
    });
  }

  onFetchVehicleDetails(): void {
    if (!this.canFetchVehicle || this.isLoadingVehicle) {
      return;
    }

    this.isLoadingVehicle = true;
    this.vehicleErrorMessage = '';
    this.vehicleData = null;

    const payload = {
      license_plate: this.vehicleForm.licensePlate.trim(),
      state: this.vehicleForm.state
    };

    this.vehicleService.getVehicleData(payload).subscribe({
      next: (response) => {
        this.isLoadingVehicle = false;
        if (response.status && response.data) {
          this.vehicleData = response.data;
          this.vehicleErrorMessage = '';
        } else {
          this.vehicleErrorMessage = response.message || 'Failed to fetch vehicle data';
        }
      },
      error: (error) => {
        this.isLoadingVehicle = false;
        this.vehicleErrorMessage = error.error?.message || 'Failed to fetch vehicle data. Please try again.';
        this.vehicleData = null;
        this.messageService.add({severity:'error', summary: 'Error', detail: this.vehicleErrorMessage});
      }
    });
  }

  onCancelVehicleForm(): void {
    // Reset form and vehicle data
    this.vehicleForm = {
      state: '',
      licensePlate: ''
    };
    this.vehicleData = null;
    this.vehicleErrorMessage = '';
  }

  onSaveVehicle(): void {
    if (!this.vehicleData) return;

    // Add the vehicle to family vehicle slots
    this.addFamilyVehicleSlot();
    
    // Set the vehicle data for the new slot
    const newSlotIndex = this.familyVehicleSlots.length - 1;
    if (newSlotIndex >= 0) {
      this.familyVehicleSlots[newSlotIndex].vehicleData = this.vehicleData;
      this.familyVehicleSlots[newSlotIndex].bookForWash = true;
    }

    // Reset the form
    this.onCancelVehicleForm();
  }

  onEditVehicle(): void {
    // Reset vehicle data to show the form again
    this.vehicleData = null;
    if (this.vehicleErrorMessage) {
      this.vehicleErrorMessage = '';
    }
  }

  // Add Vehicle Card methods
  onAddVehicle(): void {
    // Always use family vehicle slot logic now (since we're always showing that UI)
    this.addFamilyVehicleSlot();
  }

  // Method to set customer as existing (not new)
  setCustomerAsExisting(): void {
    this.isNewCustomer = false;
  }

  // Stripe payment methods
  async initializeStripePayment(): Promise<void> {
    if (this.paymentForm.method !== 'card') return;

    try {
      this.isStripeLoading = true;
      
      // Get the selected package price
      const selectedOption = this.selectedPackageOption;
      if (!selectedOption) {
        throw new Error('No package selected');
      }

      // Extract price from the selected option (you may need to adjust this based on your data structure)
      const price = this.extractPriceFromOption(selectedOption);
      
      // Create payment intent with metadata
      const metadata = {
        packageId: selectedOption.id,
        packageName: selectedOption.label,
        customerName: `${this.customerForm.firstName} ${this.customerForm.lastName}`.trim(),
        customerEmail: this.customerForm.email,
        customerPhone: this.customerForm.phone
      };
      
      this.stripeService.createPaymentIntent(price, 'usd', metadata)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => {
            this.paymentIntentResponse = response;
            this.setupStripeElements(response.clientSecret);
          },
          error: (error) => {
            console.error('Error creating payment intent:', error);
            this.isStripeLoading = false;
            this.messageService.add({
              severity: 'error',
              summary: 'Payment Error',
              detail: 'Failed to initialize payment. Please try again.'
            });
          }
        });
    } catch (error) {
      console.error('Error initializing Stripe payment:', error);
      this.isStripeLoading = false;
      this.messageService.add({
        severity: 'error',
        summary: 'Payment Error',
        detail: 'Failed to initialize payment. Please try again.'
      });
    }
  }

  private setupStripeElements(clientSecret: string): void {
    // Only proceed if we're on the payment tab
    if (this.activeTabId !== 'payment') {
      console.log('Not on payment tab, skipping Stripe element setup');
      this.isStripeLoading = false;
      return;
    }

    this.stripeService.initializeElements(clientSecret)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (cardElement) => {
          this.stripeCardElement = cardElement;
          console.log('Stripe card element created:', cardElement);
          
          // Mount the card element to the DOM with retry logic
          this.mountStripeElement(cardElement);
        },
        error: (error) => {
          console.error('Error setting up Stripe elements:', error);
          this.isStripeLoading = false;
          this.messageService.add({
            severity: 'error',
            summary: 'Payment Error',
            detail: 'Failed to load payment form. Please try again.'
          });
        }
      });
  }

  async processStripePayment(): Promise<void> {
    if (!this.paymentIntentResponse?.clientSecret) {
      this.messageService.add({
        severity: 'error',
        summary: 'Payment Error',
        detail: 'Payment not initialized. Please try again.'
      });
      return;
    }

    this.isProcessingPayment = true;

    this.stripeService.processPayment(this.paymentIntentResponse.clientSecret)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result: PaymentResult) => {
          this.isProcessingPayment = false;
          
          if (result.success) {
            this.messageService.add({
              severity: 'success',
              summary: 'Payment Successful',
              detail: `Payment completed successfully. Transaction ID: ${result.paymentIntentId}`
            });
            
            // For card payments, close the modal instead of showing payment link success
            if (this.paymentForm.method === 'card') {
              // Close the modal after successful card payment
              setTimeout(() => {
                this.onClose();
              }, 2000);
            } else {
              // Show payment success modal only for payment links
              this.showPaymentSuccess = true;
            }
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Payment Failed',
              detail: result.error || 'Payment failed. Please try again.'
            });
          }
        },
        error: (error) => {
          this.isProcessingPayment = false;
          console.error('Payment processing error:', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Payment Error',
            detail: error.message || 'Payment failed. Please try again.'
          });
        }
      });
  }

  private extractPriceFromOption(option: WashTierOption): number {
    // Extract price from the priceLabel (e.g., "$29.99" -> 2999 cents)
    const priceMatch = option.priceLabel.match(/\$([\d.]+)/);
    if (priceMatch) {
      const price = parseFloat(priceMatch[1]);
      return Math.round(price * 100); // Convert to cents
    }
    
    // Fallback price
    return 2999; // $29.99 in cents
  }

  /**
   * Mount Stripe element with retry logic
   */
  private mountStripeElement(cardElement: any, retryCount: number = 0): void {
    const maxRetries = 5;
    const retryDelay = 500; // 500ms between retries

    // Double-check we're still on the payment tab
    if (this.activeTabId !== 'payment') {
      console.log('Tab changed, not mounting Stripe elements');
      this.isStripeLoading = false;
      return;
    }

    const cardContainer = document.getElementById('card-element');
    console.log(`Attempt ${retryCount + 1}: Card container found:`, cardContainer);
    
    if (cardContainer && cardElement) {
      // Clear any existing content
      cardContainer.innerHTML = '';
      
      try {
        cardElement.mount(cardContainer);
        console.log('✅ Stripe card element mounted successfully');
        
        // Add event listeners for input validation
        setTimeout(() => {
          const inputs = cardContainer.querySelectorAll('input');
          inputs.forEach(input => {
            input.addEventListener('input', () => {
              // Trigger change detection
              this.onPaymentInputChange();
            });
          });
        }, 100);

        // Listen for Stripe card element change events
        if (cardElement && cardElement.on) {
          cardElement.on('change', (event: any) => {
            console.log('Stripe card change event:', event);
            this.isCardComplete = event.complete || false;
            this.onPaymentInputChange();
          });
        }
        
        // Hide loading state after successful mounting
        this.isStripeLoading = false;
      } catch (mountError) {
        console.error('Error mounting card element:', mountError);
        this.isStripeLoading = false;
      this.messageService.add({
          severity: 'error',
          summary: 'Payment Error',
          detail: 'Failed to load card input. Please try again.'
        });
      }
    } else {
      console.warn(`Card container not found or card element is null (attempt ${retryCount + 1}/${maxRetries})`);
      
      if (retryCount < maxRetries) {
        // Retry after a delay
        setTimeout(() => {
          this.mountStripeElement(cardElement, retryCount + 1);
        }, retryDelay);
      } else {
        // Max retries reached
        console.error('Failed to mount Stripe element after maximum retries');
        this.isStripeLoading = false;
        
        // Only show error message if we're still on payment tab
        if (this.activeTabId === 'payment') {
          this.messageService.add({
            severity: 'error',
            summary: 'Payment Error',
            detail: 'Failed to load card input. Please refresh and try again.'
          });
        }
      }
    }
  }



  // Toggle booking selection for family plan vehicles


  // Clear vehicle form data
  clearVehicleForm(): void {
    this.vehicleForm.state = '';
    this.vehicleForm.licensePlate = '';
    this.vehicleData = null;
    this.vehicleErrorMessage = '';
    this.isLoadingVehicle = false;
  }

  // Save vehicle from form to vehicles array
  saveVehicleFromForm(): void {
    if (!this.vehicleData) {
      this.messageService.add({
        severity: 'error',
        summary: 'Vehicle Error',
        detail: 'Please fetch vehicle details first'
      });
      return;
    }

    // Check if vehicle already exists
    const existingVehicleIndex = this.vehicles.findIndex(v => 
      v.licensePlate === this.vehicleForm.licensePlate && v.state === this.vehicleForm.state
    );

    if (existingVehicleIndex !== -1) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Vehicle Exists',
        detail: 'This vehicle is already in the list'
      });
      return;
    }

    // Create vehicle object
    const vehicle = {
      id: Date.now(), // Simple ID generation
      state: this.vehicleForm.state,
      licensePlate: this.vehicleForm.licensePlate,
      vehicleData: this.vehicleData
    };

    // Add to vehicles array
    this.vehicles.push(vehicle);
    
    // Clear form
    this.clearVehicleForm();
    
    this.messageService.add({
      severity: 'success',
      summary: 'Vehicle Saved',
      detail: `Vehicle ${vehicle.licensePlate} added successfully`
    });
  }



  onCardClosed(): void {
    this.showAddVehicleCard = false;
  }

  // Remove vehicle from array
  removeVehicle(index: number): void {
    if (index >= 0 && index < this.vehicles.length) {
      const removedVehicle = this.vehicles.splice(index, 1)[0];
      console.log('Vehicle removed:', removedVehicle);
      console.log('Total vehicles:', this.vehicles.length);
      
      this.messageService.add({
        severity: 'info',
        summary: 'Vehicle Removed',
        detail: `Vehicle ${removedVehicle.licensePlate || 'removed'}`
      });
    }
  }

  // Edit vehicle in array
  editVehicle(index: number): void {
    if (index >= 0 && index < this.vehicles.length) {
      this.vehicleToEdit = this.vehicles[index];
      this.editMode = true;
      this.showAddVehicleCard = true;
    }
  }

  onBackdropClick(event: MouseEvent): void {
    // Prevent closing when clicking inside modal container
    if (event && event.target) {
      const targetElement = event.target as HTMLElement;
      if (targetElement.classList && targetElement.classList.contains('modal-overlay')) {
        this.onClose();
      }
    }
  }

  onClose(): void {
    this.close.emit();
  }

  async onContinue(): Promise<void> {
    if (this.activeTabId === 'select-car') {
      this.setActiveTab('customer-info');
      return;
    }
    if (this.activeTabId === 'customer-info') {
      if (!this.isCustomerFormValid) return;
      // Validate customer before proceeding
      this.validateCustomerAndContinue();
      return;
    }
    if (this.activeTabId === 'vehicle-details') {
      if (!this.isVehicleFormValid) return;
      
      // For family plans, auto-save all vehicles with data
      if (this.isSelectedPackageFamilyPlan) {
        this.familyVehicleSlots.forEach((slot, index) => {
          if (slot.vehicleData && !slot.bookForWash) {
            // Auto-select vehicles that have data but aren't selected
            slot.bookForWash = true;
          }
        });
      }
      
      // For single vehicle plans, ensure vehicle data is saved
      if (!this.isSelectedPackageFamilyPlan && this.vehicleData) {
        // Add the vehicle to family vehicle slots for consistency
        if (this.familyVehicleSlots.length === 0) {
          this.familyVehicleSlots = [{
            id: 1,
          state: this.vehicleForm.state,
          licensePlate: this.vehicleForm.licensePlate,
            vehicleData: this.vehicleData,
            isLoading: false,
            errorMessage: '',
            bookForWash: true
          }];
        }
      }
      
      this.setActiveTab('payment');
      return;
    }
    if (this.activeTabId === 'payment') {
      if (!this.isPaymentFormValid()) return;
      
      // Handle different payment methods
      if (this.paymentForm.method === 'card') {
        // Process card payment
        await this.processStripePayment();
      } else {
        // Show payment link success modal
        this.showPaymentSuccess = true;
      }
      return;
    }
    this.continue.emit({ tierId: this.selectedTierId, optionId: this.selectedOptionId });
  }

  trackByTier(_: number, tier: WashTier): string { return tier?.id || ''; }
  trackByOption(_: number, option: WashTierOption): string { return option?.id || ''; }

  /**
   * Validate customer and proceed to next tab
   */
  private validateCustomerAndContinue(): void {
    const email = this.customerForm.email?.trim();
    if (!email) {
      this.customerValidationError = 'Email is required to validate customer.';
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: this.customerValidationError
      });
      return;
    }

    // Ensure firstName is not empty (required by API)
    if (!this.customerForm.firstName?.trim()) {
      this.customerValidationError = 'First Name is required to create a customer.';
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: this.customerValidationError
      });
      return;
    }

    // Log the form data for debugging
    console.log('🔍 Customer form data:', {
      firstName: this.customerForm.firstName?.trim(),
      lastName: this.customerForm.lastName?.trim(),
      email: this.customerForm.email?.trim(),
      phone: this.customerForm.phone?.trim()
    });

    this.isCheckingCustomer = true;
    this.customerValidationError = '';

    // Check if customer exists by email
    this.customerService.getCustomers({ search: email }).subscribe({
      next: (response) => {
        this.isCheckingCustomer = false;
        
        if (response.status && response.data && response.data.items && response.data.items.length > 0) {
          // Customer found - check if details match
          const customer = response.data.items[0];
          console.log('🔍 Customer found with email:', email);
          this.handleExistingCustomer(customer);
        } else {
          // Customer not found - create new customer
          console.log('🔍 No customer found with email:', email, '- creating new customer');
          this.createNewCustomer();
        }
      },
      error: (error) => {
        this.isCheckingCustomer = false;
        console.error('Error checking customer:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Validation Error',
          detail: 'Error checking customer. Please try again.'
        });
      }
    });
  }

  /**
   * Handle existing customer found
   */
  private handleExistingCustomer(customer: any): void {
    // Store the customer ID for later use
    this.customerId = customer.id;
    
    // Check if name and phone number match the existing customer
    const existingName = customer.name || '';
    const existingFirstName = customer.first_name || '';
    const existingLastName = customer.last_name || '';
    const existingPhone = customer.contact || '';
    
    const currentFirstName = this.customerForm.firstName?.trim() || '';
    const currentLastName = this.customerForm.lastName?.trim() || '';
    const currentFullName = `${currentFirstName} ${currentLastName}`.trim();
    const currentPhone = this.customerForm.phone?.trim() || '';
    
    console.log('🔍 Comparing customer details:', {
      existing: { 
        name: existingName, 
        first_name: existingFirstName, 
        last_name: existingLastName, 
        phone: existingPhone 
      },
      current: { 
        first_name: currentFirstName, 
        last_name: currentLastName, 
        full_name: currentFullName, 
        phone: currentPhone 
      }
    });
    
    // Check if name matches - try multiple comparison methods
    let nameMatches = false;
    
    // Method 1: Compare with combined name field
    if (existingName && currentFullName) {
      nameMatches = existingName.toLowerCase() === currentFullName.toLowerCase();
      console.log('🔍 Name comparison (combined):', { existingName, currentFullName, matches: nameMatches });
    }
    
    // Method 2: Compare with separate first_name and last_name fields
    if (!nameMatches && existingFirstName && existingLastName) {
      const existingFullName = `${existingFirstName} ${existingLastName}`.trim();
      nameMatches = existingFullName.toLowerCase() === currentFullName.toLowerCase();
      console.log('🔍 Name comparison (separate):', { existingFullName, currentFullName, matches: nameMatches });
    }
    
    // Method 3: Compare individual fields
    if (!nameMatches && existingFirstName && existingLastName) {
      const firstNameMatches = existingFirstName.toLowerCase() === currentFirstName.toLowerCase();
      const lastNameMatches = existingLastName.toLowerCase() === currentLastName.toLowerCase();
      nameMatches = firstNameMatches && lastNameMatches;
      console.log('🔍 Name comparison (individual):', { 
        firstNameMatches, 
        lastNameMatches, 
        matches: nameMatches 
      });
    }
    
    const phoneMatches = existingPhone.replace(/\D/g, '') === currentPhone.replace(/\D/g, '');
    
    console.log('🔍 Final match results:', { nameMatches, phoneMatches });
    
    if (nameMatches && phoneMatches) {
      // Name and phone match - use existing customer directly
      console.log('✅ Customer details match - using existing customer directly');
      
      // Show success message
      this.messageService.add({
        severity: 'success',
        summary: 'Customer Found',
        detail: `Using existing customer: ${currentFullName}`
      });
      
      // Proceed to next tab
      this.setActiveTab('vehicle-details');
    } else {
      // Name or phone doesn't match - show duplicate modal
      console.log('⚠️ Customer details don\'t match - showing duplicate modal');
      
      this.existingCustomer = {
        name: existingName,
        email: customer.email || this.customerForm.email,
        contact: existingPhone,
        initials: this.getInitials(existingName)
      };
      
      this.isDuplicateModalOpen = true;
    }
  }

  /**
   * Create new customer
   */
  private createNewCustomer(): void {
    // Ensure firstName is not empty (required by API)
    if (!this.customerForm.firstName?.trim()) {
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'First Name is required to create a customer.'
      });
      this.isCreatingCustomer = false;
      return;
    }

    // Ensure lastName is not empty (required by API)
    if (!this.customerForm.lastName?.trim()) {
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Last Name is required to create a customer.'
      });
      this.isCreatingCustomer = false;
      return;
    }

    const customerData: CustomerData = {
      firstName: this.customerForm.firstName.trim(),
      lastName: this.customerForm.lastName?.trim() || '',
      phone: this.customerForm.phone,
      email: this.customerForm.email,
      licensePlate: '', // Will be set from vehicle form
      customerType: 'Regular'
    };

    console.log('🔍 Creating customer with data:', customerData);
    this.pendingCustomerData = customerData;
    this.isCreatingCustomer = true;
    
    // Create customer without force_create first
    this.customerService.createCustomer(customerData, false).subscribe({
      next: (response) => {
        this.isCreatingCustomer = false;
        console.log('Customer created successfully:', response);
        this.handleSuccessfulCustomerCreation(response.data);
      },
      error: (error) => {
        this.isCreatingCustomer = false;
        console.error('Error creating customer:', error);
        
        // Check if it's a duplicate customer error
        if (this.isDuplicateCustomerError(error)) {
          this.handleDuplicateCustomerError(error, customerData);
        } else {
          this.handleCustomerCreationError(error);
        }
      }
    });
  }

  /**
   * Check if error indicates duplicate customer
   */
  private isDuplicateCustomerError(error: any): boolean {
    return error.status === 409 || 
           (error.error && error.error.message && error.error.message.toLowerCase().includes('duplicate')) ||
           (error.error && error.error.message && error.error.message.toLowerCase().includes('already exists'));
  }

  /**
   * Handle duplicate customer error
   */
  private handleDuplicateCustomerError(error: any, customerData: CustomerData): void {
    if (error.error && error.error.existing_customer) {
      const existing = error.error.existing_customer;
      this.existingCustomer = {
        name: existing.name || `${customerData.firstName} ${customerData.lastName}`,
        email: existing.email || customerData.email,
        contact: existing.contact || customerData.phone,
        initials: this.getInitials(existing.name || `${customerData.firstName} ${customerData.lastName}`)
      };
    } else {
      this.existingCustomer = {
        name: `${customerData.firstName} ${customerData.lastName}`,
        email: customerData.email,
        contact: customerData.phone,
        initials: this.getInitials(`${customerData.firstName} ${customerData.lastName}`)
      };
    }
    
    this.isDuplicateModalOpen = true;
  }

  /**
   * Handle customer creation error
   */
  private handleCustomerCreationError(error: any): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: error.error?.message || 'Failed to create customer. Please try again.'
    });
  }

  /**
   * Handle successful customer creation
   */
  private handleSuccessfulCustomerCreation(customerData: any): void {
    this.customerId = customerData.id;
    
    // Log the response to see what fields are available
    console.log('🔍 Customer creation response:', customerData);
    
    // Construct the name from available fields
    let customerName = '';
    if (customerData.name) {
      customerName = customerData.name;
    } else if (customerData.first_name && customerData.last_name) {
      customerName = `${customerData.first_name} ${customerData.last_name}`.trim();
    } else if (customerData.first_name) {
      customerName = customerData.first_name;
    } else {
      // Fallback to form data
      customerName = `${this.customerForm.firstName?.trim() || ''} ${this.customerForm.lastName?.trim() || ''}`.trim();
    }
    
    console.log('🔍 Constructed customer name:', customerName);
    
    this.messageService.add({
      severity: 'success',
      summary: 'Customer Created',
      detail: `${customerName} has been added to your customer list.`
    });
    
    // Proceed to next tab
    this.setActiveTab('vehicle-details');
  }

  /**
   * Get initials from name
   */
  private getInitials(name: string): string {
    return name.split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .substring(0, 2);
  }

  /**
   * Handle duplicate modal close
   */
  onCloseDuplicateModal(): void {
    this.isDuplicateModalOpen = false;
    this.existingCustomer = null;
    this.pendingCustomerData = null;
  }

  /**
   * Handle update existing customer
   */
  onUpdateExistingCustomer(): void {
    if (this.existingCustomer) {
      // Use the stored customer ID (customerId is already set in handleExistingCustomer)
      this.messageService.add({
        severity: 'info',
        summary: 'Using Existing Customer',
        detail: `Using existing customer: ${this.existingCustomer.name}`
      });
      
      // Proceed to next tab
      this.setActiveTab('vehicle-details');
    }
    
    this.isDuplicateModalOpen = false;
    this.existingCustomer = null;
  }

  /**
   * Handle create new customer
   */
  onCreateNewCustomer(): void {
    if (this.pendingCustomerData) {
      this.isCreatingCustomer = true;
      
      // Retry creation with force_create = true
      this.customerService.createCustomer(this.pendingCustomerData, true).subscribe({
        next: (response) => {
          this.isCreatingCustomer = false;
          console.log('Customer created successfully with force_create:', response);
          this.handleSuccessfulCustomerCreation(response.data);
        },
        error: (error) => {
          this.isCreatingCustomer = false;
          console.error('Error creating customer with force_create:', error);
          this.handleCustomerCreationError(error);
        }
      });
    }
    
    this.isDuplicateModalOpen = false;
    this.existingCustomer = null;
  }

  setActiveTab(tabId: string): void {
    // Only allow navigation to accessible tabs
    if (tabId && this.isTabAccessible(tabId)) {
      this.activeTabId = tabId;
      this.updateTabArrows();
      
      // Create order when navigating to payment tab
      if (tabId === 'payment') {
        this.createOrder();
        // Stripe will be initialized after order creation completes
      }
    }
  }

  isTabAccessible(tabId: string): boolean {
    if (!tabId) return false;
    
    const tabIndex = this.stepTabs.findIndex(tab => tab.id === tabId);
    
    // Always allow access to completed tabs and current tab
    if (this.isTabCompleted(tabId) || tabId === this.activeTabId) {
      return true;
    }
    
    // For non-completed tabs, only allow access to the immediate next step
    switch (tabId) {
      case 'select-car':
        return true; // Always accessible
      case 'customer-info':
        return this.isTabCompleted('select-car'); // Only if car wash is completed
      case 'vehicle-details':
        return this.isTabCompleted('customer-info'); // Only if customer info is completed
      case 'payment':
        return this.isTabCompleted('vehicle-details'); // Only if vehicle details is completed
      default:
        return false;
    }
  }

  isTabCompleted(tabId: string): boolean {
    if (!tabId) return false;
    
    switch (tabId) {
      case 'select-car':
        return this.selectedOptionId !== '';
      case 'customer-info':
        return this.isCustomerFormValid;
      case 'vehicle-details':
        return this.isVehicleFormValid;
      case 'payment':
        return false; // Payment is never "completed" in this flow
      default:
        return false;
    }
  }

  getTabState(tabId: string): 'current' | 'completed' | 'accessible' | 'disabled' {
    if (!tabId) return 'disabled';
    
    if (tabId === this.activeTabId) {
      return 'current';
    }
    if (this.isTabCompleted(tabId)) {
      return 'completed';
    }
    // All non-current, non-completed tabs are disabled (light gray)
    return 'disabled';
  }

  onTabScroll(container: HTMLElement): void {
    if (container) {
      const maxScrollLeft = container.scrollWidth - container.clientWidth;
      this.canScrollLeft = container.scrollLeft > 0;
      this.canScrollRight = container.scrollLeft < maxScrollLeft - 1;
    }
  }

  scrollTabs(direction: 'left' | 'right', container: HTMLElement): void {
    if (container) {
      const amount = container.clientWidth * 0.6;
      container.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
    }
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (this.updateTabArrows) {
        this.updateTabArrows();
      }
      
      // Don't initialize Stripe here - wait until payment tab is actually selected
    }, 100);
  }

  ngOnInit(): void {
    this.loadCarWashPackages();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isOpen']) {
      const currentValue = changes['isOpen'].currentValue;
      const previousValue = changes['isOpen'].previousValue;
      
      if (currentValue && !previousValue) {
        // Modal is being opened
        // Reload packages when modal is opened
        this.loadCarWashPackages();
        // Wait for modal to render and measure overflow
        setTimeout(() => this.updateTabArrows());
        
        // Always initialize family vehicle slots when modal opens
        setTimeout(() => {
          this.initializeFamilyVehicleSlots();
        }, 100);
        
        // Don't initialize Stripe here - wait until payment tab is actually active
      } else if (!currentValue && previousValue) {
        // Modal is being closed - clean up Stripe elements
        this.stripeService.destroyElements();
        this.stripeCardElement = null;
        this.isStripeLoading = false;
      }
    }
  }

  ngOnDestroy(): void {
    // Clean up Stripe elements
    if (this.stripeCardElement) {
      try {
        this.stripeCardElement.destroy();
        this.stripeCardElement = null;
      } catch (error) {
        console.log('Error destroying Stripe element on destroy:', error);
      }
    }
    
    this.destroy$.next();
    this.destroy$.complete();
    // Clean up Stripe elements
    this.stripeService.destroyElements();
  }

  loadCarWashPackages(): void {
    this.isLoadingPackages = true;
    this.packageService.getCarWashPackages().subscribe({
      next: (response) => {
        this.isLoadingPackages = false;
        if (response.status && response.data && Array.isArray(response.data)) {
          this.washTiers = this.transformApiPackagesToWashTiers(response.data);
          // Update default selections after packages are loaded
          if (this.washTiers && this.washTiers.length > 0) {
            this.selectedTierId = this.washTiers[0].id;
            if (this.washTiers[0].options && this.washTiers[0].options.length > 0) {
              this.selectedOptionId = this.washTiers[0].options[0].id;
            }
          }
        }
      },
      error: (error) => {
        this.isLoadingPackages = false;
        console.error('Failed to load car wash packages:', error);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load car wash packages. Please try again.'
        });
      }
    });
  }

  private transformApiPackagesToWashTiers(packagesData: Package[]): WashTier[] {
    // Transform the API response array to match the WashTier interface
    if (!packagesData || !Array.isArray(packagesData)) {
      return [];
    }
    
    const washTiers: WashTier[] = [];

    packagesData.forEach(packageData => {
      if (!packageData.package_status) {
        // Skip inactive packages
        return;
      }

      const washTier: WashTier = {
        id: packageData.id || '',
        name: packageData.package_name || '',
        features: packageData.features || [],
        options: []
      };

      // Add single wash option if available and price > 0
      if (packageData.single_list_price && parseFloat(packageData.single_list_price) > 0) {
        washTier.options.push({
          id: `${packageData.id || ''}-single`,
          label: 'Single Wash',
          description: `${(packageData.features || []).length} benefits`,
          priceLabel: `$${parseFloat(packageData.single_list_price || '0').toFixed(2)}`,
          originalPriceLabel: packageData.single_strikeoff_price ? `$${parseFloat(packageData.single_strikeoff_price).toFixed(2)}` : '',
          type: 'single',
          family_plan: packageData.family_plan
        });
      }

      // Add monthly option if available and price > 0
      if (packageData.monthly_list_price && parseFloat(packageData.monthly_list_price) > 0) {
        washTier.options.push({
          id: `${packageData.id || ''}-monthly`,
          label: 'Monthly',
          description: `${(packageData.features || []).length} benefits • ${packageData.wash_count_period || 'Unlimited'} washes`,
          priceLabel: `$${parseFloat(packageData.monthly_list_price || '0').toFixed(2)}/mo`,
          originalPriceLabel: packageData.monthly_strikeoff_price ? `$${parseFloat(packageData.monthly_strikeoff_price).toFixed(2)}` : '',
          type: 'monthly',
          note: `This booking is valid for ${packageData.wash_count_frequency || 1} month(s).`,
          family_plan: packageData.family_plan
        });
      }

      // Only add tiers that have at least one option
      if (washTier.options.length > 0) {
        washTiers.push(washTier);
      }
    });

    return washTiers;
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateTabArrows();
  }

  private updateTabArrows(): void {
    const el = this.tabListContainerRef?.nativeElement;
    if (!el) return;
    const overflow = el.scrollWidth - el.clientWidth;
    const maxScrollLeft = overflow > 0 ? overflow : 0;
    this.canScrollLeft = el.scrollLeft > 0;
    // Show right arrow whenever there is overflow, regardless of current scroll
    this.canScrollRight = overflow > 1 && el.scrollLeft < maxScrollLeft - 1;
    if (overflow > 1 && el.scrollLeft === 0) {
      this.canScrollRight = true;
    }
  }

  onBack(): void {
    if (this.activeTabId === 'customer-info') {
      this.setActiveTab('select-car');
    } else if (this.activeTabId === 'vehicle-details') {
      this.setActiveTab('customer-info');
    }
  }

  get sectionTitle(): string {
    if (!this.activeTabId) return '';
    
    switch (this.activeTabId) {
      case 'select-car':
        return 'Select Car Wash';
      case 'customer-info':
        return 'Customer Information';
      case 'vehicle-details':
        return 'Vehicle Details';
      case 'payment':
        return 'Payment';
      default:
        return '';
    }
  }

  // Family vehicle management methods
  initializeFamilyVehicleSlots(): void {
    // Initialize slots based on plan type
    if (this.isFamilyPlanEnabled || this.selectedPackageOption?.family_plan === true) {
      // Initialize with 2 default empty slots for family plans
      this.familyVehicleSlots = [
        {
          id: 1,
          state: '',
          licensePlate: '',
          vehicleData: null,
          isLoading: false,
          errorMessage: '',
          bookForWash: true  // Vehicle 1 checked by default
        },
        {
          id: 2,
          state: '',
          licensePlate: '',
          vehicleData: null,
          isLoading: false,
          errorMessage: '',
          bookForWash: false  // Vehicle 2 unchecked by default
        }
      ];
      this.familyPlanVehicleCount = 2; // Set initial count
    } else {
      // Initialize with 1 slot for non-family plans
      this.familyVehicleSlots = [
        {
          id: 1,
          state: '',
          licensePlate: '',
          vehicleData: null,
          isLoading: false,
          errorMessage: '',
          bookForWash: true  // Single vehicle always checked
        }
      ];
      this.familyPlanVehicleCount = 1; // Set initial count
    }
  }

  onVehicleCountChange(): void {
    // Adjust familyVehicleSlots array based on selected count
    const currentCount = this.familyVehicleSlots.length;
    const targetCount = this.familyPlanVehicleCount;
    
    if (targetCount > currentCount) {
      // Add more slots
      for (let i = currentCount; i < targetCount; i++) {
        this.addFamilyVehicleSlot();
      }
    } else if (targetCount < currentCount) {
      // Remove excess slots
      this.familyVehicleSlots.splice(targetCount);
    }
  }

  removeFamilyVehicle(index: number): void {
    if (index >= 0 && index < this.familyVehicleSlots.length && this.familyVehicleSlots.length > 1) {
      this.familyVehicleSlots.splice(index, 1);
      
      // Reassign IDs to maintain order
      this.familyVehicleSlots.forEach((slot, i) => {
        slot.id = i + 1;
      });
      
      this.messageService.add({
        severity: 'info',
        summary: 'Vehicle Removed',
        detail: `Vehicle ${index + 1} has been removed.`
      });
    }
  }

  addFamilyVehicleSlot(): void {
    if (this.canAddMoreVehicles) {
    const newSlot: FamilyVehicleSlot = {
      id: this.familyVehicleSlots.length + 1,
      state: '',
      licensePlate: '',
      vehicleData: null,
      isLoading: false,
      errorMessage: '',
      bookForWash: false
    };

    this.familyVehicleSlots.push(newSlot);
      
      this.messageService.add({
        severity: 'success',
        summary: 'Vehicle Slot Added',
        detail: `Vehicle ${this.familyVehicleSlots.length} slot has been added.`
      });
    }
  }

  trackByVehicleSlot(index: number, slot: FamilyVehicleSlot): number {
    return slot.id;
  }



  // Family vehicle form methods
  onCancelFamilyVehicleForm(slotIndex: number): void {
    // Reset the vehicle slot form
    if (this.familyVehicleSlots[slotIndex]) {
      this.familyVehicleSlots[slotIndex].state = '';
      this.familyVehicleSlots[slotIndex].licensePlate = '';
      this.familyVehicleSlots[slotIndex].vehicleData = null;
      this.familyVehicleSlots[slotIndex].errorMessage = '';
      this.familyVehicleSlots[slotIndex].isLoading = false;
    }
  }





  onToggleFamilyPlan(): void {
    if (!this.isFamilyPlanEnabled) {
      // First time clicking - enable family plan
      this.isFamilyPlanEnabled = true;
      
      // Reinitialize vehicle slots based on new family plan state
      this.initializeFamilyVehicleSlots();
      
      this.messageService.add({
        severity: 'info',
        summary: 'Family Plan',
        detail: 'Family plan enabled. You can now add multiple vehicles.'
      });
    } else {
      // Family plan is already enabled - add a new vehicle
      this.addFamilyVehicleSlot();
    }
  }

  // Event handlers for AddVehicleFormComponent
  onVehicleFormChange(formData: VehicleFormData): void {
    this.vehicleForm = formData;
  }

  onVehicleDataChange(vehicleData: VehicleData | null): void {
    this.vehicleData = vehicleData;
  }

  onVehicleErrorMessageChange(errorMessage: string): void {
    this.vehicleErrorMessage = errorMessage;
  }

  onIsLoadingVehicleChange(isLoading: boolean): void {
    this.isLoadingVehicle = isLoading;
  }

  onBookingChange(isChecked: boolean): void {
    // Handle booking change for single vehicle
    // For single vehicle, booking is always enabled
  }

  // Helper methods for family vehicle slots with reusable component
  getFamilyVehicleForm(slotIndex: number): VehicleFormData {
    const slot = this.familyVehicleSlots[slotIndex];
    return {
      state: slot.state,
      licensePlate: slot.licensePlate
    };
  }

  onFamilyVehicleFormChange(formData: VehicleFormData, slotIndex: number): void {
    if (slotIndex >= 0 && slotIndex < this.familyVehicleSlots.length) {
      this.familyVehicleSlots[slotIndex].state = formData.state;
      this.familyVehicleSlots[slotIndex].licensePlate = formData.licensePlate;
      
      // Clear error message when form changes
      if (this.familyVehicleSlots[slotIndex].errorMessage) {
        this.familyVehicleSlots[slotIndex].errorMessage = '';
      }
    }
  }

  onFamilyVehicleDataChange(vehicleData: VehicleData | null, slotIndex: number): void {
    if (slotIndex >= 0 && slotIndex < this.familyVehicleSlots.length) {
      this.familyVehicleSlots[slotIndex].vehicleData = vehicleData;
    }
  }

  onFamilyVehicleErrorMessageChange(errorMessage: string, slotIndex: number): void {
    if (slotIndex >= 0 && slotIndex < this.familyVehicleSlots.length) {
      this.familyVehicleSlots[slotIndex].errorMessage = errorMessage;
    }
  }

  onFamilyIsLoadingVehicleChange(isLoading: boolean, slotIndex: number): void {
    if (slotIndex >= 0 && slotIndex < this.familyVehicleSlots.length) {
      this.familyVehicleSlots[slotIndex].isLoading = isLoading;
    }
  }

  onFamilyBookingChange(isChecked: boolean, slotIndex: number): void {
    if (slotIndex >= 0 && slotIndex < this.familyVehicleSlots.length) {
      if (isChecked) {
        // Radio button behavior: uncheck all other vehicles
        this.familyVehicleSlots.forEach((slot, index) => {
          slot.bookForWash = index === slotIndex;
        });
      } else {
        // If unchecking the selected vehicle, keep it selected (radio behavior)
        this.familyVehicleSlots[slotIndex].bookForWash = true;
      }
    }
  }

}


