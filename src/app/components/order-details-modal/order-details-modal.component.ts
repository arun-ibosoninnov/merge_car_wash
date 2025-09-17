import { Component, Input, Output, EventEmitter, ViewChild, ElementRef, AfterViewInit, OnChanges, SimpleChanges, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { Order, OrderStatus } from '../../orders/models/order.models';
import { OrderUtils } from '../../orders/utils/order.utils';
import { VehicleCardComponent, Vehicle } from '../vehicle-card/vehicle-card.component';
import { PaymentInfoCardComponent } from '../payment-info-card/payment-info-card.component';
import { PaymentTransactionCardComponent, PaymentLineItem } from '../payment-transaction-card/payment-transaction-card.component';
import { PaymentService, PaymentTransactionHistory } from '../../services/payment.service';
import { PdfService, InvoiceData } from '../../services/pdf.service';
import { OrdersService } from '../../orders/services/orders.service';
import { VehicleService } from '../../services/vehicle.service';
import { FamilyPlanVehicle } from '../../shared/types';
import { CancelOrderModalComponent } from '../cancel-order-modal/cancel-order-modal.component';
import { CancellationService } from '../../services/cancellation.service';

@Component({
  selector: 'app-order-details-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, VehicleCardComponent, PaymentInfoCardComponent, PaymentTransactionCardComponent, CancelOrderModalComponent],
  templateUrl: './order-details-modal.component.html',
  styleUrls: ['./order-details-modal.component.scss']
})
export class OrderDetailsModalComponent implements AfterViewInit, OnChanges {
  @Input() order: Order | null = null;
  @Input() isOpen: boolean = false;
  @Output() closeModal = new EventEmitter<void>();
  @Output() orderCancelled = new EventEmitter<Order>();

  @ViewChild('orderTabListContainer') orderTabListContainer?: ElementRef<HTMLDivElement>;

  activeTab: string = 'order-summary';
  showDropdown: boolean = false;
  
  // Cancel order modal
  showCancelOrderModal: boolean = false;

  // Family plan state
  familyPlanVehicles: FamilyPlanVehicle[] = [];
  selectedVehicleId: string | null = null;
  editingFamilyVehicle: FamilyPlanVehicle | null = null;

  // Edit mode state for Vehicle Details
  isVehicleEditMode: boolean = false;
  vehicleFetchSuccess: boolean = false;
  vehicleForm: {
    state: string;
    licensePlate: string;
    vehicle: string;
    year: string;
    make: string;
    model: string;
  } = {
    state: '',
    licensePlate: '',
    vehicle: '',
    year: '',
    make: '',
    model: ''
  };

  // Simple state list for select
  states = [
    'Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','District of Columbia','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming'
  ];

  tabs = [
    { id: 'order-summary', label: 'Order Summary', icon: 'clipboard_list' },
    { id: 'customer-info', label: 'Customer Info', icon: 'user' },
    { id: 'vehicle-details', label: 'Vehicle Details', icon: 'car' },
    { id: 'payment', label: 'Payment', icon: 'credit_card' }
  ];

  // Tab scrolling state
  canScrollLeft = false;
  canScrollRight = true;

  transactionHistories: PaymentTransactionHistory[] = [];

  constructor(
    private paymentService: PaymentService,
    private pdfService: PdfService,
    private messageService: MessageService,
    private ordersService: OrdersService,
    private vehicleService: VehicleService,
    private cancellationService: CancellationService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Reset state when modal is closed
    if (changes['isOpen'] && changes['isOpen'].previousValue === true && changes['isOpen'].currentValue === false) {
      this.resetModalState();
    }
  }

  ngAfterViewInit(): void {
    // Initialize arrow visibility once view is ready
    setTimeout(() => this.updateTabScrollState());
    // Preload payment transaction if we already have an order id
    setTimeout(() => this.fetchTransactionHistory(), 0);
  }

  onTabScroll(): void {
    this.updateTabScrollState();
  }

  private updateTabScrollState(): void {
    const container = this.orderTabListContainer?.nativeElement;
    if (!container) return;
    this.canScrollLeft = container.scrollLeft > 0;
    this.canScrollRight = Math.ceil(container.scrollLeft + container.clientWidth) < container.scrollWidth;
  }

  scrollTabs(direction: 'left' | 'right'): void {
    const container = this.orderTabListContainer?.nativeElement;
    if (!container) return;
    const delta = container.clientWidth * 0.8;
    // Scroll in the natural direction
    container.scrollBy({ left: direction === 'right' ? delta : -delta, behavior: 'smooth' });
    // Update arrow visibility after the scroll animation
    setTimeout(() => this.updateTabScrollState(), 300);
  }

  onClose(): void {
    this.resetModalState();
    this.closeModal.emit();
  }

  private resetModalState(): void {
    // Reset all modal state to initial values
    this.activeTab = 'order-summary';
    this.isVehicleEditMode = false;
    this.vehicleFetchSuccess = false;
    this.transactionHistories = [];
    this.showDropdown = false;
    this.familyPlanVehicles = [];
    this.selectedVehicleId = null;
    this.editingFamilyVehicle = null;
    
    // Reset vehicle form
    this.vehicleForm = {
      state: '',
      licensePlate: '',
      vehicle: '',
      year: '',
      make: '',
      model: ''
    };
    
    // Reset scroll state
    this.canScrollLeft = false;
    this.canScrollRight = false;
    
    // Reset tab scroll position
    setTimeout(() => {
      if (this.orderTabListContainer?.nativeElement) {
        this.orderTabListContainer.nativeElement.scrollLeft = 0;
      }
    }, 0);
  }

  setActiveTab(tabId: string): void {
    console.log('🚗 setActiveTab called with:', tabId);
    this.activeTab = tabId;
    if (tabId === 'payment') {
      this.fetchTransactionHistory();
    }
    if (tabId === 'vehicle-details') {
      console.log('🚗 Vehicle details tab activated, calling tryLoadFamilyPlanVehicles...');
      this.tryLoadFamilyPlanVehicles();
    }
    // Ensure the active tab is fully visible
    setTimeout(() => this.ensureActiveTabFullyVisible(), 0);
  }

  private ensureActiveTabFullyVisible(): void {
    const container = this.orderTabListContainer?.nativeElement;
    if (!container) return;
    const activeEl = container.querySelector('.tab-item.active') as HTMLElement | null;
    if (!activeEl) return;
    const padding = 60; // account for arrow overlays and some spacing
    const elLeft = activeEl.offsetLeft - padding;
    const elRight = activeEl.offsetLeft + activeEl.offsetWidth + padding;
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;
    if (elLeft < viewLeft) {
      container.scrollTo({ left: elLeft, behavior: 'smooth' });
    } else if (elRight > viewRight) {
      container.scrollTo({ left: elRight - container.clientWidth, behavior: 'smooth' });
    }
    this.updateTabScrollState();
  }

  getStatusClass(status: OrderStatus): string {
    return `status-${status.color}`;
  }

  private fetchTransactionHistory(): void {
    if (!this.order?.id || this.transactionHistories.length) return;
    this.paymentService.getTransactionHistory(this.order.id).subscribe({
      next: (res: any) => {
        const th = res?.transactionHistory;
        if (!th) return;
        this.transactionHistories = Array.isArray(th) ? th : [th];
      },
      error: () => {
        // Silent fail; keep UI without transaction card
      }
    });
  }

  formatAmountCents(amountInMinorUnits: string | number | null | undefined): string {
    const numeric = Number(amountInMinorUnits ?? 0);
    const dollars = isFinite(numeric) ? numeric / 100 : 0;
    return `$${dollars.toFixed(2)}`;
  }

  getTransactionItems(th: PaymentTransactionHistory): PaymentLineItem[] {
    const items: PaymentLineItem[] = [
      { label: th.package_name || 'Express Wash Membership', amount: this.formatAmountCents(th.amount) }
    ];
    if (th.voucher_code) {
      const discount = typeof th.discount === 'string' && th.discount ? th.discount : '0.00';
      items.push({ label: `Voucher (${th.voucher_code})`, amount: `- $${discount}` });
    }
    items.push({ label: 'Taxes + Fees', amount: '$0.00' });
    return items;
  }

  onDownloadInvoice(transaction: PaymentTransactionHistory): void {
    if (!this.order) return;

    const invoiceData: InvoiceData = {
      order: this.order,
      transaction: transaction,
      customerInfo: {
        name: this.order.customerName,
        email: this.order.email,
        phone: this.order.phone,
        address: 'Sanger, Sanger, California, 93657' // Default billing address
      },
      businessInfo: {
        name: 'Way.com Car Wash',
        address: '123 Main Street, Sanger, CA 93657',
        phone: '(555) 123-4567',
        email: 'support@way.com'
      }
    };

    try {
      this.pdfService.generateInvoice(invoiceData);
      
      // Small delay to ensure PDF download starts, then show success toast
      setTimeout(() => {
        this.messageService.add({
          severity: 'success',
          summary: 'Invoice saved to device!',
          detail: 'The invoice has been downloaded to your device.'
        });
      }, 100);
    } catch (error) {
      // Show error toast if PDF generation fails
      this.messageService.add({
        severity: 'error',
        summary: 'Download failed',
        detail: 'There was an error generating the invoice. Please try again.'
      });
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  getTransactionType(): string {
    return this.order ? OrderUtils.getTransactionType(this.order) : 'Single';
  }

  isMembershipTransaction(): boolean {
    return this.getTransactionType() === 'Membership';
  }

  formatPrice(): string {
    return this.order ? OrderUtils.formatPrice(this.order) : '';
  }

  getVehicleName(): string {
    return this.order ? OrderUtils.getVehicleName(this.order) : 'Unknown Vehicle';
  }

  getVinNumber(): string {
    // Use the sample VIN from design for now, fallback to utility method
    return this.order?.vinNumber || 'KNADE123766181505';
  }

  getFamilyPlanStatus(): string {
    // Use the sample value from design for now, fallback to utility method
    return this.order ? (this.order.isFamilyPlanVehicle !== undefined ? 
      (this.order.isFamilyPlanVehicle ? 'Yes' : 'No') : 'Yes') : 'Yes';
  }

  get isSaveDisabled(): boolean {
    // Keep disabled until a fetch occurs and plate + state present
    const hasRequired = !!this.vehicleForm.state && !!this.vehicleForm.licensePlate;
    return !this.vehicleFetchSuccess || !hasRequired;
  }

  // Family Plan helpers
  private tryLoadFamilyPlanVehicles(): void {
    console.log('🚗 tryLoadFamilyPlanVehicles called', { orderId: this.order?.orderId, customerId: this.order?.customerId });
    
    if (!this.order?.customerId) {
      console.log('🚗 No customer ID available, exiting');
      return;
    }
    // Avoid refetching if already loaded
    if (this.familyPlanVehicles.length > 0) {
      console.log('🚗 Family plan vehicles already loaded, skipping fetch');
      return;
    }
    
    console.log('🚗 Fetching family plan vehicles for customer:', this.order.customerId);
    this.vehicleService.getFamilyPlanVehicles(this.order.customerId).subscribe({
      next: (res) => {
        console.log('🚗 Family plan vehicles API response:', res);
        const vehicles = res?.data ?? [];
        this.familyPlanVehicles = Array.isArray(vehicles) ? vehicles : [];
        console.log('🚗 Processed family plan vehicles:', this.familyPlanVehicles);
        
        // Match the order's license plate with family plan vehicles
        console.log('🚗 Calling findMatchingVehicleByLicensePlate...');
        this.selectedVehicleId = this.findMatchingVehicleByLicensePlate();
        console.log('🚗 Selected vehicle ID:', this.selectedVehicleId);
      },
      error: (error) => {
        console.log('🚗 Error fetching family plan vehicles:', error);
        // Silently ignore; will fall back to regular vehicle UI
        this.familyPlanVehicles = [];
      }
    });
  }

  isFamilyPlanOrder(): boolean {
    // Consider it family plan if API returned vehicles flagged as family plan
    return this.familyPlanVehicles.some(v => v.is_family_plan);
  }

  getVehicleDisplayName(vehicle: FamilyPlanVehicle): string {
    const year = vehicle.year ? String(vehicle.year) : '';
    const make = vehicle.make || '';
    const model = vehicle.model || '';
    return [year, make, model].filter(Boolean).join(' ').trim();
  }

  private findMatchingVehicleByLicensePlate(): string | null {
    if (!this.order || this.familyPlanVehicles.length === 0) {
      console.log('🚗 No order or family plan vehicles available');
      return null;
    }

    console.log('🚗 Order license plate:', this.order.licensePlate);
    console.log('🚗 Family plan vehicles:', this.familyPlanVehicles.map(v => ({
      id: v.id,
      license_plate: v.license_plate,
      make: v.make,
      model: v.model,
      year: v.year
    })));

    // Match by license plate from the order
    if (this.order?.licensePlate) {
      const matchByLicense = this.familyPlanVehicles.find(
        vehicle => vehicle.license_plate && 
        vehicle.license_plate.toLowerCase() === this.order?.licensePlate?.toLowerCase()
      );
      
      if (matchByLicense) {
        console.log('🚗 ✅ Found matching vehicle by license plate:', {
          orderId: this.order?.orderId,
          orderLicensePlate: this.order?.licensePlate,
          matchedVehicle: {
            id: matchByLicense.id,
            license_plate: matchByLicense.license_plate,
            make: matchByLicense.make,
            model: matchByLicense.model
          }
        });
        return matchByLicense.id;
      } else {
        console.log('🚗 ❌ No vehicle found matching license plate:', this.order?.licensePlate);
      }
    } else {
      console.log('🚗 ⚠️ Order has no license plate to match');
    }

    // No match found - leave unselected for user to choose
    return null;
  }

  selectVehicle(vehicleId: string): void {
    this.selectedVehicleId = vehicleId;
  }

  onEditFamilyVehicle(vehicle: FamilyPlanVehicle, event?: Event): void {
    event?.stopPropagation();
    
    // Enter edit mode for family plan vehicle
    this.editingFamilyVehicle = vehicle;
    this.isVehicleEditMode = true;
    this.vehicleFetchSuccess = false;

    // Populate form with family plan vehicle data
    this.vehicleForm = {
      state: '', // Will need to be filled or fetched
      licensePlate: vehicle.license_plate || '',
      vehicle: this.getVehicleDisplayName(vehicle),
      year: vehicle.year ? String(vehicle.year) : '',
      make: vehicle.make || '',
      model: vehicle.model || ''
    };
    
    console.log('🚗 Editing family plan vehicle:', vehicle);
  }

  onDeleteFamilyVehicle(vehicle: FamilyPlanVehicle, event?: Event): void {
    event?.stopPropagation();
    this.messageService.add({ severity: 'info', summary: 'Delete Vehicle', detail: `${this.getVehicleDisplayName(vehicle)} (coming soon)` });
  }

  onAddVehicle(): void {
    this.messageService.add({ severity: 'info', summary: 'Add Vehicle', detail: 'Add vehicle flow coming soon' });
  }

  onCancelFamilyPlan(): void {
    this.onClose();
  }

  onBackFamilyPlan(): void {
    this.setActiveTab('order-summary');
  }

  onSelectVehicle(): void {
    if (!this.selectedVehicleId) return;
    const vehicle = this.familyPlanVehicles.find(v => v.id === this.selectedVehicleId);
    if (!vehicle) return;
    this.messageService.add({ severity: 'success', summary: 'Vehicle Selected', detail: `${this.getVehicleDisplayName(vehicle)} selected` });
  }

  onEditVehicle(): void {
    // Enter edit mode and seed form values from current order
    this.isVehicleEditMode = true;
    this.vehicleFetchSuccess = false;

    const vehicleName = this.getVehicleName();
    const parsed = this.parseVehicleName(vehicleName);

    this.vehicleForm = {
      state: '',
      licensePlate: this.order?.licensePlate || '',
      vehicle: vehicleName,
      year: parsed.year,
      make: parsed.make,
      model: parsed.model
    };
  }

  onCancelVehicleEdit(): void {
    this.isVehicleEditMode = false;
    this.vehicleFetchSuccess = false;
    this.editingFamilyVehicle = null;
  }

  onSaveVehicleEdit(): void {
    if (!this.order || this.isSaveDisabled) {
      return;
    }

    if (this.editingFamilyVehicle) {
      // Save family plan vehicle edit
      this.saveFamilyPlanVehicleEdit();
    } else {
      // Save regular vehicle edit
      const { year, make, model, licensePlate } = this.vehicleForm;
      const nameParts = [year, make, model].filter(Boolean).join(' ').trim();
      this.order.vehicleInfo = nameParts || this.order.vehicleInfo;
      this.order.licensePlate = licensePlate || this.order.licensePlate;
    }

    // Exit edit mode
    this.isVehicleEditMode = false;
    this.editingFamilyVehicle = null;
  }

  private saveFamilyPlanVehicleEdit(): void {
    if (!this.editingFamilyVehicle) return;

    const { year, make, model, licensePlate } = this.vehicleForm;
    
    // Update the family plan vehicle in the local array
    const vehicleIndex = this.familyPlanVehicles.findIndex(v => v.id === this.editingFamilyVehicle!.id);
    if (vehicleIndex !== -1) {
      this.familyPlanVehicles[vehicleIndex] = {
        ...this.familyPlanVehicles[vehicleIndex],
        year: year ? parseInt(year) : this.familyPlanVehicles[vehicleIndex].year,
        make: make || this.familyPlanVehicles[vehicleIndex].make,
        model: model || this.familyPlanVehicles[vehicleIndex].model,
        license_plate: licensePlate || this.familyPlanVehicles[vehicleIndex].license_plate
      };
      
      console.log('🚗 Family plan vehicle updated:', this.familyPlanVehicles[vehicleIndex]);
      this.messageService.add({ 
        severity: 'success', 
        summary: 'Vehicle Updated', 
        detail: `${this.getVehicleDisplayName(this.familyPlanVehicles[vehicleIndex])} has been updated` 
      });
    }
  }

  onFetchVehicleDetails(): void {
    // Simulate fetch success UX (from Figma). Hook up API here when available.
    this.vehicleFetchSuccess = true;
  }

  private parseVehicleName(name: string): { year: string; make: string; model: string } {
    // Attempt to parse formats like: "2022 Porsche 911 GT3 RS"
    const tokens = name.trim().split(/\s+/);
    let year = '';
    let make = '';
    let model = '';

    if (tokens.length > 0 && /^\d{4}$/.test(tokens[0])) {
      year = tokens[0];
      make = tokens[1] || '';
      model = tokens.slice(2).join(' ');
    } else {
      make = tokens[0] || '';
      model = tokens.slice(1).join(' ');
    }

    return { year, make, model };
  }

  onDeleteVehicle(): void {
    // Implement delete vehicle functionality
    if (this.order) {
      const confirmDelete = confirm(`Are you sure you want to delete the vehicle ${this.getVehicleName()}?`);
      if (confirmDelete) {
        console.log('Delete vehicle confirmed for order:', this.order.orderId);
        // This would typically call an API to remove the vehicle
      }
    }
  }

  get vehicleCardData(): Vehicle | null {
    if (!this.order) return null;
    return {
      id: this.order.id,
      name: this.getVehicleName(),
      licensePlate: this.order.licensePlate,
      vin: this.getVinNumber(),
      isFamilyPlanVehicle: this.order.isFamilyPlanVehicle ?? true
    };
  }

  onVehicleEdit(): void {
    this.onEditVehicle();
  }

  onVehicleDelete(): void {
    this.onDeleteVehicle();
  }

  // Dropdown functionality
  toggleDropdown(event: Event): void {
    event.stopPropagation();
    this.showDropdown = !this.showDropdown;
  }

  // Close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    this.showDropdown = false;
  }

  // Cancel order functionality
  canCancelOrder(): boolean {
    return this.order ? OrderUtils.canBeCancelled(this.order) : false;
  }

  canShowActions(): boolean {
    // Always show actions (three dots) - view option is always available
    return true;
  }

  onCancelOrder(): void {
    if (!this.order) return;
    
    this.showDropdown = false;
    this.showCancelOrderModal = true;
  }

  onCancelOrderConfirm(data: { order: Order; reason: string; action?: string }): void {
    // The cancellation is already handled in the modal, just update the UI
    console.log('Order cancelled with reason:', data.reason);
    
    // Update the order status locally
    if (this.order) {
      this.order.status = { label: 'Cancelled', value: 'cancelled', color: 'red' };
    }
    
    // Emit the cancelled order to parent component
    if (this.order) {
      this.orderCancelled.emit(this.order);
    }
    
    // Check if action is 'book-again' to trigger create order
    if (data.action === 'book-again') {
      // Close the order details modal and trigger add order modal
      this.onClose();
      // You might need to emit an event to the parent to show add order modal
      // For now, we'll just close the modal
    } else {
      // Only show success message if not booking again
      this.messageService.add({
        severity: 'success',
        summary: 'Order Cancelled',
        detail: `Order ${this.order?.orderId} has been cancelled successfully.`
      });
    }
    
    this.closeCancelOrderModal();
  }

  closeCancelOrderModal(): void {
    this.showCancelOrderModal = false;
  }
}
