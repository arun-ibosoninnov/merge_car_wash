import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { HostListener } from '@angular/core';
import { OrderDetailsModalComponent } from '../components/order-details-modal/order-details-modal.component';
import { AddOrderModalComponent } from '../components/add-order-modal/add-order-modal.component';
import { CancelOrderModalComponent } from '../components/cancel-order-modal/cancel-order-modal.component';
import { CancellationReasonModalComponent } from '../components/cancellation-reason-modal/cancellation-reason-modal.component';
import { OrdersService } from './services/orders.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { OrderUtils } from './utils/order.utils';
import { 
  Order, 
  OrderStatus, 
  OrderStats, 
  OrderFilters, 
  StatusFilters, 
  WashTypeFilters,
  WashType 
} from './models/order.models';
import { PaginationBarComponent, PaginationData } from '../shared/components/pagination-bar/pagination-bar.component';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SideNavComponent,
    HeaderComponent,
    OrderDetailsModalComponent,
    AddOrderModalComponent,
    CancelOrderModalComponent,
    CancellationReasonModalComponent,
    ToastModule,
    PaginationBarComponent
  ],
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.scss']
})
export class OrdersComponent implements OnInit, AfterViewInit {
  @ViewChild('tableScrollWrapper') tableScrollWrapper!: ElementRef;
  currentLocation: string = 'Harlem';
  searchTerm: string = '';
  itemsPerPage: number = 10;
  currentPage: number = 1;
  totalItems: number = 0;
  loading: boolean = false;

  orderStats: OrderStats[] = [];
  orderStatuses: OrderStatus[] = [];
  washTypes: WashType[] = [];
  orders: Order[] = [];

  showFilterModal: boolean = false;
  
  filters: OrderFilters = {
    carWashType: {
      monthlyMembership: false,
      singleWash: false
    },
    status: {
      completed: false,
      pending: false,
      canceled: false,
      scheduled: false,
      inProgress: false
    },
    source: {
      wayCom: false,
      scanAndGo: false,
      wayApp: false,
      website: false
    }
  };
  
  // Dropdown functionality
  openDropdownId: string | null = null;
  selectedOrderForDropdown: Order | null = null;
  
  // Order details modal
  showOrderDetailsModal: boolean = false;
  selectedOrder: Order | null = null;

  // Add order modal
  showAddOrderModal: boolean = false;
  
  // Cancel order modal
  showCancelOrderModal: boolean = false;
  orderToCancel: Order | null = null;
  
  // Sorting functionality
  sortColumn: string | null = null;
  sortDirection: 'asc' | 'desc' | 'none' = 'none';
  originalOrders: Order[] = []; // Store original order
  
  // Status filter functionality
  showStatusFilterModal: boolean = false;
  statusFilters: StatusFilters = {
    completed: false,
    inProgress: false,
    scheduled: false,
    cancelled: false,
    pending: false
  };
  appliedStatusFilters: StatusFilters = {
    completed: false,
    inProgress: false,
    scheduled: false,
    cancelled: false,
    pending: false
  };

  // Wash type filter functionality
  showWashTypeFilterModal: boolean = false;
  washTypeFilters: WashTypeFilters = {
    singleWash: false,
    unlimitedWash: false
  };
  appliedWashTypeFilters: WashTypeFilters = {
    singleWash: false,
    unlimitedWash: false
  };

  // Drag scrolling properties
  private isDragging: boolean = false;
  private startX: number = 0;
  private scrollLeft: number = 0;
  private lastX: number = 0;
  private velocityX: number = 0;
  private lastMoveTime: number = 0;
  private momentumAnimation: number | null = null;

  constructor(
    private ordersService: OrdersService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.initializeData();
    this.loadOrders();
  }

  ngAfterViewInit(): void {
    this.initializeDragScrolling();
  }

  private initializeData(): void {
    this.orderStatuses = this.ordersService.getOrderStatuses();
    this.washTypes = this.ordersService.getWashTypes();
  }

  private loadOrders(): void {
    this.loading = true;
    
    this.ordersService.loadOrders(this.currentPage, this.itemsPerPage, this.searchTerm).subscribe({
      next: (response) => {
        this.orders = response.orders;
        this.totalItems = response.totalItems;
        
        this.updateOrderStats();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading orders:', error);
        this.loading = false;
      }
    });
  }

  private updateOrderStats(): void {
    this.orderStats = this.ordersService.calculateOrderStats(this.orders);
  }

  private initializeDragScrolling(): void {
    const scrollWrapper = this.tableScrollWrapper.nativeElement;

    // Mouse events for desktop
    scrollWrapper.addEventListener('mousedown', this.handleMouseDown.bind(this));
    scrollWrapper.addEventListener('mousemove', this.handleMouseMove.bind(this));
    scrollWrapper.addEventListener('mouseup', this.handleMouseUp.bind(this));
    scrollWrapper.addEventListener('mouseleave', this.handleMouseUp.bind(this));

    // Touch events for mobile/tablet
    scrollWrapper.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
    scrollWrapper.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
    scrollWrapper.addEventListener('touchend', this.handleTouchEnd.bind(this));

    // Prevent default drag behavior on images and links within the table
    scrollWrapper.addEventListener('dragstart', (e: Event) => {
      e.preventDefault();
    });
  }

  private handleMouseDown(e: MouseEvent): void {
    // Don't start dragging if clicking on interactive elements
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' || 
        target.tagName === 'A' || 
        target.tagName === 'INPUT' || 
        target.tagName === 'SELECT' || 
        target.closest('button') || 
        target.closest('a') || 
        target.closest('.action-button') ||
        target.closest('.order-link')) {
      return;
    }

    // Stop any ongoing momentum animation
    this.stopMomentumAnimation();

    this.isDragging = true;
    this.startX = e.pageX - this.tableScrollWrapper.nativeElement.offsetLeft;
    this.lastX = this.startX;
    this.scrollLeft = this.tableScrollWrapper.nativeElement.scrollLeft;
    this.velocityX = 0;
    this.lastMoveTime = Date.now();
    this.tableScrollWrapper.nativeElement.style.cursor = 'grabbing';
    this.tableScrollWrapper.nativeElement.style.userSelect = 'none';
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.isDragging) return;
    e.preventDefault();
    
    const x = e.pageX - this.tableScrollWrapper.nativeElement.offsetLeft;
    const currentTime = Date.now();
    const timeDelta = currentTime - this.lastMoveTime;
    
    // Calculate velocity for momentum scrolling
    if (timeDelta > 0) {
      this.velocityX = (x - this.lastX) / timeDelta;
    }
    
    const walk = (x - this.startX) * 1.5; // Reduced scroll speed multiplier for smoother feel
    
    // Use requestAnimationFrame for smoother scrolling
    requestAnimationFrame(() => {
      this.tableScrollWrapper.nativeElement.scrollLeft = this.scrollLeft - walk;
    });
    
    this.lastX = x;
    this.lastMoveTime = currentTime;
  }

  private handleMouseUp(): void {
    if (this.isDragging) {
      this.isDragging = false;
      this.tableScrollWrapper.nativeElement.style.cursor = 'grab';
      this.tableScrollWrapper.nativeElement.style.userSelect = 'auto';
      
      // Start momentum scrolling if there's sufficient velocity
      this.startMomentumScrolling();
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    // Don't start dragging if touching interactive elements
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' || 
        target.tagName === 'A' || 
        target.tagName === 'INPUT' || 
        target.tagName === 'SELECT' || 
        target.closest('button') || 
        target.closest('a') || 
        target.closest('.action-button') ||
        target.closest('.order-link')) {
      return;
    }

    // Stop any ongoing momentum animation
    this.stopMomentumAnimation();

    this.isDragging = true;
    this.startX = e.touches[0].pageX - this.tableScrollWrapper.nativeElement.offsetLeft;
    this.lastX = this.startX;
    this.scrollLeft = this.tableScrollWrapper.nativeElement.scrollLeft;
    this.velocityX = 0;
    this.lastMoveTime = Date.now();
  }

  private handleTouchMove(e: TouchEvent): void {
    if (!this.isDragging) return;
    e.preventDefault();
    
    const x = e.touches[0].pageX - this.tableScrollWrapper.nativeElement.offsetLeft;
    const currentTime = Date.now();
    const timeDelta = currentTime - this.lastMoveTime;
    
    // Calculate velocity for momentum scrolling
    if (timeDelta > 0) {
      this.velocityX = (x - this.lastX) / timeDelta;
    }
    
    const walk = (x - this.startX) * 1.5; // Reduced scroll speed for smoother feel
    
    // Use requestAnimationFrame for smoother scrolling
    requestAnimationFrame(() => {
      this.tableScrollWrapper.nativeElement.scrollLeft = this.scrollLeft - walk;
    });
    
    this.lastX = x;
    this.lastMoveTime = currentTime;
  }

  private handleTouchEnd(): void {
    if (this.isDragging) {
      this.isDragging = false;
      
      // Start momentum scrolling if there's sufficient velocity
      this.startMomentumScrolling();
    }
  }

  private startMomentumScrolling(): void {
    // Only start momentum if velocity is significant enough
    const minVelocity = 0.1;
    if (Math.abs(this.velocityX) < minVelocity) {
      return;
    }

    let currentVelocity = this.velocityX * 300; // Scale velocity
    const friction = 0.95; // Deceleration factor
    const minVelocityThreshold = 0.5;

    const animate = () => {
      if (Math.abs(currentVelocity) < minVelocityThreshold) {
        this.stopMomentumAnimation();
        return;
      }

      const currentScrollLeft = this.tableScrollWrapper.nativeElement.scrollLeft;
      const newScrollLeft = currentScrollLeft - currentVelocity;
      
      // Check boundaries
      const maxScrollLeft = this.tableScrollWrapper.nativeElement.scrollWidth - this.tableScrollWrapper.nativeElement.clientWidth;
      
      if (newScrollLeft < 0 || newScrollLeft > maxScrollLeft) {
        this.stopMomentumAnimation();
        return;
      }

      this.tableScrollWrapper.nativeElement.scrollLeft = newScrollLeft;
      currentVelocity *= friction;

      this.momentumAnimation = requestAnimationFrame(animate);
    };

    this.momentumAnimation = requestAnimationFrame(animate);
  }

  private stopMomentumAnimation(): void {
    if (this.momentumAnimation) {
      cancelAnimationFrame(this.momentumAnimation);
      this.momentumAnimation = null;
    }
  }

  onSearch(event: any): void {
    this.searchTerm = event.target.value;
    this.currentPage = 1; // Reset to first page when searching
    this.loadOrders(); // Reload orders with search term
  }

  onLocationChange(event: any): void {
    this.currentLocation = event.target.value;
    // Implement location filter logic
  }

  onFilter(): void {
    this.showFilterModal = true;
  }

  closeFilterModal(): void {
    this.showFilterModal = false;
  }

  clearFilters(): void {
    this.filters = {
      carWashType: {
        monthlyMembership: false,
        singleWash: false
      },
      status: {
        completed: false,
        pending: false,
        canceled: false,
        scheduled: false,
        inProgress: false
      },
      source: {
        wayCom: false,
        scanAndGo: false,
        wayApp: false,
        website: false
      }
    };
  }

  applyFilters(): void {
    // Implement filter logic here
    // Applied filters
    this.closeFilterModal();
  }

  onAddOrder(): void {
    this.showAddOrderModal = true;
  }

  onCloseAddOrder(): void {
    this.showAddOrderModal = false;
  }

  onContinueAddOrder(_payload: { tierId: string; optionId: string }): void {
    // For now, just close modal and keep placeholder for future steps
    this.showAddOrderModal = false;
  }

  getStatusClass(status: OrderStatus): string {
    return this.ordersService.getStatusClass(status);
  }

  getWashTypeClass(washType: string): string {
    return this.ordersService.getWashTypeClass(washType);
  }

  get filteredOrders(): Order[] {
    let filtered = this.orders;

    // Apply search filter
    filtered = this.ordersService.filterOrdersBySearch(filtered, this.searchTerm);

    // Apply status filter
    filtered = this.ordersService.filterOrdersByStatus(filtered, this.appliedStatusFilters);

    // Apply wash type filter
    filtered = this.ordersService.filterOrdersByWashType(filtered, this.appliedWashTypeFilters);

    return filtered;
  }

  get paginatedOrders(): Order[] {
    // Since we're getting paginated data from the API, just return the orders
    // The API already handles pagination based on currentPage and itemsPerPage
    return this.filteredOrders;
  }

  get paginationData(): PaginationData {
    return {
      currentPage: this.currentPage,
      totalPages: this.totalPages,
      totalItems: this.totalItems,
      itemsPerPage: this.itemsPerPage
    };
  }

  get paginationInfo(): string {
    return this.ordersService.getPaginationInfo(this.currentPage, this.itemsPerPage, this.totalItems);
  }

  get totalPages(): number {
    // Ensure we don't divide by zero and handle edge cases
    if (!this.totalItems || this.totalItems === 0) {
      return 1;
    }
    const pages = Math.ceil(this.totalItems / this.itemsPerPage);
    console.log('TotalPages calculation:', {
      totalItems: this.totalItems,
      itemsPerPage: this.itemsPerPage,
      calculatedPages: pages
    });
    return pages;
  }

  // Pagination methods
  onPageChange(page: number): void {
    console.log('onPageChange called with:', page, 'totalPages:', this.totalPages);
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadOrders();
    }
  }

  onItemsPerPageChange(newItemsPerPage: number): void {
    this.itemsPerPage = newItemsPerPage;
    this.currentPage = 1; // Reset to first page
    this.loadOrders();
  }

  // Legacy methods for backward compatibility (can be removed after migration)
  goToPage(page: number): void {
    this.onPageChange(page);
  }

  previousPage(): void {
    this.onPageChange(this.currentPage - 1);
  }

  nextPage(): void {
    this.onPageChange(this.currentPage + 1);
  }

  // Dropdown methods
  toggleDropdown(event: Event, orderId: string) {
    event.stopPropagation();
    console.log('Dropdown clicked for order:', orderId);
    console.log('Current openDropdownId:', this.openDropdownId);
    
    if (this.openDropdownId === orderId) {
      this.openDropdownId = null;
      this.selectedOrderForDropdown = null;
      console.log('Closing dropdown');
    } else {
      this.openDropdownId = orderId;
      this.selectedOrderForDropdown = this.orders.find(order => order.id === orderId) || null;
      console.log('Opening dropdown for order:', orderId);
      
      // Position the dropdown correctly
      setTimeout(() => {
        const button = event.target as HTMLElement;
        const dropdown = document.querySelector('.dropdown-menu') as HTMLElement;
        if (button && dropdown) {
          const rect = button.getBoundingClientRect();
          dropdown.style.top = (rect.bottom + 5) + 'px';
          dropdown.style.left = (rect.right - dropdown.offsetWidth) + 'px';
        }
      }, 0);
    }
  }

  viewOrder(order: Order) {
    // View order functionality
    this.openDropdownId = null;
    this.selectedOrder = order;
    this.showOrderDetailsModal = true;
  }

  cancelOrder(order: Order) {
    this.openDropdownId = null;
    this.orderToCancel = order;
    this.showCancelOrderModal = true;
  }

  onCancelOrderConfirm(data: { order: Order; reason: string; action?: string }) {
    // The cancellation is already handled in the modal, just close the modal and refresh orders
    console.log('Order cancelled with reason:', data.reason);
    
    // Check if action is 'book-again' to trigger create order
    if (data.action === 'book-again') {
      this.showAddOrderModal = true;
    } else {
      // Only show success message if not booking again
      this.messageService.add({
        severity: 'success',
        summary: 'Order Cancelled',
        detail: `Order ${data.order.orderId} has been cancelled successfully.`
      });
    }
    
    this.loadOrders();
    this.closeCancelOrderModal();
  }

  closeCancelOrderModal() {
    this.showCancelOrderModal = false;
    this.orderToCancel = null;
  }

  // Close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    
    // Close dropdown if clicking outside
    if (!target.closest('.actions')) {
      this.openDropdownId = null;
    }
    
    // Close status filter modal if clicking outside
    if (!target.closest('.status-header')) {
      this.showStatusFilterModal = false;
    }
    
    // Close wash type filter modal if clicking outside
    if (!target.closest('.wash-type-header')) {
      this.showWashTypeFilterModal = false;
    }
  }

  // Sorting functionality
  sortByOrderId() {
    if (this.sortColumn === 'orderId') {
      // Toggle sort direction if already sorting by orderId
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // Set new sort column and default to ascending
      this.sortColumn = 'orderId';
      this.sortDirection = 'asc';
    }

    // Sort the orders array using service
    this.orders = this.ordersService.sortOrdersByOrderId(this.orders, this.sortDirection);
  }

  sortByDateTime() {
    // Always sort in ascending order (oldest to newest)
    this.sortColumn = 'dateTime';
    this.sortDirection = 'asc';

    // Sort the orders array using service
    this.orders = this.ordersService.sortOrdersByDateTime(this.orders, this.sortDirection);
  }

  getSortIcon(column: string): string {
    if (this.sortColumn === column) {
      if (column === 'orderId') {
        return '/assets/images/numberical_sort.png';
      } else if (column === 'dateTime') {
        return '/assets/images/time_sort_ascending.png';
      }
    }
    return '/assets/images/tabler_arrows_sort.png';
  }

  // Status filter methods
  onStatusFilter(event: Event) {
    // Copy applied filters to current filters when opening modal
    this.statusFilters = { ...this.appliedStatusFilters };
    this.showStatusFilterModal = true;
    
    // Position the modal below the status header
    setTimeout(() => {
      const statusHeader = (event.target as HTMLElement).closest('.status-header') as HTMLElement;
      const modal = document.querySelector('.status-filter-modal') as HTMLElement;
      
      if (statusHeader && modal) {
        const rect = statusHeader.getBoundingClientRect();
        modal.style.top = `${rect.bottom + 5}px`;
        modal.style.left = `${rect.right}px`; // Start the modal from the right edge of the header
      }
    });
  }

  closeStatusFilterModal() {
    this.showStatusFilterModal = false;
    // Reset statusFilters to applied state when canceling
    this.statusFilters = { ...this.appliedStatusFilters };
  }

  clearStatusFilters() {
    this.statusFilters = {
      completed: false,
      inProgress: false,
      scheduled: false,
      cancelled: false,
      pending: false
    };
  }

  applyStatusFilters() {
    // Apply the selected filters
    this.appliedStatusFilters = { ...this.statusFilters };
    this.showStatusFilterModal = false;
    // Reset to first page after applying filters
    this.currentPage = 1;
  }

  // Check if there are any selected filters that are different from applied filters
  get hasFilterChanges(): boolean {
    return JSON.stringify(this.statusFilters) !== JSON.stringify(this.appliedStatusFilters);
  }

  // Check if any filters are selected
  get hasSelectedFilters(): boolean {
    return Object.values(this.statusFilters).some(filter => filter);
  }

  // Check if any status filters are currently applied
  get hasAppliedStatusFilters(): boolean {
    return Object.values(this.appliedStatusFilters).some(filter => filter);
  }

  // Wash type filter methods
  onWashTypeFilter(event: Event) {
    // Copy applied filters to current filters when opening modal
    this.washTypeFilters = { ...this.appliedWashTypeFilters };
    this.showWashTypeFilterModal = true;
    
    // Position the modal below the wash type header
    setTimeout(() => {
      const washTypeHeader = (event.target as HTMLElement).closest('.wash-type-header') as HTMLElement;
      const modal = document.querySelector('.wash-type-filter-modal') as HTMLElement;
      
      if (washTypeHeader && modal) {
        const rect = washTypeHeader.getBoundingClientRect();
        modal.style.top = `${rect.bottom + 5}px`;
        modal.style.left = `${rect.right}px`; // Start the modal from the right edge of the header
      }
    });
  }

  closeWashTypeFilterModal() {
    this.showWashTypeFilterModal = false;
    // Reset washTypeFilters to applied state when canceling
    this.washTypeFilters = { ...this.appliedWashTypeFilters };
  }

  clearWashTypeFilters() {
    this.washTypeFilters = {
      singleWash: false,
      unlimitedWash: false
    };
  }

  applyWashTypeFilters() {
    // Apply the selected filters
    this.appliedWashTypeFilters = { ...this.washTypeFilters };
    this.showWashTypeFilterModal = false;
    // Reset to first page after applying filters
    this.currentPage = 1;
  }

  // Check if any wash type filters are selected
  get hasSelectedWashTypeFilters(): boolean {
    return Object.values(this.washTypeFilters).some(filter => filter);
  }

  // Check if any wash type filters are currently applied
  get hasAppliedWashTypeFilters(): boolean {
    return Object.values(this.appliedWashTypeFilters).some(filter => filter);
  }

  // Order details modal methods
  openOrderDetails(order: Order) {
    this.selectedOrder = order;
    this.showOrderDetailsModal = true;
  }

  closeOrderDetails() {
    this.showOrderDetailsModal = false;
    this.selectedOrder = null;
  }

  onOrderCancelled(cancelledOrder: Order) {
    // Reload orders to reflect the cancellation
    this.loadOrders();
    
    // Close the modal
    this.closeOrderDetails();
  }

  canCancelOrder(order: Order): boolean {
    return OrderUtils.canBeCancelled(order);
  }

  canShowActions(order: Order): boolean {
    // Always show actions (three dots) - view option is always available
    return true;
  }

  // Prevent text selection during horizontal scrolling
  @HostListener('mousedown', ['$event'])
  onMouseDown(event: MouseEvent) {
    const target = event.target as HTMLElement;
    const tableWrapper = target.closest('.table-scroll-wrapper');
    
    if (tableWrapper) {
      tableWrapper.classList.add('dragging');
      document.addEventListener('mouseup', this.onMouseUp.bind(this), { once: true });
      document.addEventListener('mouseleave', this.onMouseUp.bind(this), { once: true });
    }
  }

  @HostListener('touchstart', ['$event'])
  onTouchStart(event: TouchEvent) {
    const target = event.target as HTMLElement;
    const tableWrapper = target.closest('.table-scroll-wrapper');
    
    if (tableWrapper) {
      tableWrapper.classList.add('dragging');
      document.addEventListener('touchend', this.onTouchEnd.bind(this), { once: true });
    }
  }

  onMouseUp() {
    const tableWrapper = document.querySelector('.table-scroll-wrapper');
    if (tableWrapper) {
      tableWrapper.classList.remove('dragging');
    }
  }

  onTouchEnd() {
    const tableWrapper = document.querySelector('.table-scroll-wrapper');
    if (tableWrapper) {
      tableWrapper.classList.remove('dragging');
    }
  }
}