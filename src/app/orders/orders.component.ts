import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { OrderDetailsModalComponent } from '../components/order-details-modal/order-details-modal.component';
import { AddOrderModalComponent } from '../components/add-order-modal/add-order-modal.component';
import { CancelOrderModalComponent } from '../components/cancel-order-modal/cancel-order-modal.component';
import { OrdersService } from './services/orders.service';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { RoleService } from '../services/role.service';
import { UserRole } from '../shared/types/role.interface';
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
import { EmptyResultComponent } from '../shared/components/empty-result/empty-result.component';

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
    ToastModule,
    PaginationBarComponent,
    EmptyResultComponent
  ],
  templateUrl: './orders.component.html',
  styleUrls: ['./orders.component.scss']
})
export class OrdersComponent implements OnInit, AfterViewInit {
  @ViewChild('tableScrollWrapper') tableScrollWrapper!: ElementRef;
  currentLocation = 'Harlem';
  searchTerm = '';
  itemsPerPage = 10;
  currentPage = 1;
  totalItems = 0;
  loading = false;

  orderStats: OrderStats[] = [];
  orderStatuses: OrderStatus[] = [];
  washTypes: WashType[] = [];
  orders: Order[] = [];

  showFilterModal = false;
  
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
  showOrderDetailsModal = false;
  selectedOrder: Order | null = null;

  // Add order modal
  showAddOrderModal = false;
  
  // Cancel order modal
  showCancelOrderModal = false;
  orderToCancel: Order | null = null;
  
  // Sorting functionality
  sortColumn: string | null = null;
  sortDirection: 'asc' | 'desc' | 'none' = 'none';
  
  // Status filter functionality
  showStatusFilterModal = false;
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
  showWashTypeFilterModal = false;
  washTypeFilters: WashTypeFilters = {
    singleWash: false,
    unlimitedWash: false
  };
  appliedWashTypeFilters: WashTypeFilters = {
    singleWash: false,
    unlimitedWash: false
  };

  // Drag scrolling properties
  private isDragging = false;
  private startX = 0;
  private scrollLeft = 0;
  private lastX = 0;
  private velocityX = 0;
  private lastMoveTime = 0;
  private momentumAnimation: number | null = null;

  private readonly ordersService = inject(OrdersService);
  private readonly messageService = inject(MessageService);
  private readonly roleService = inject(RoleService);

  get isAdminUser(): boolean {
    return this.roleService.getCurrentUserRole() === UserRole.ADMIN;
  }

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
    scrollWrapper.addEventListener('dragstart', (e: Event) => e.preventDefault());
  }

  private handleMouseDown(e: MouseEvent): void {
    // Don't start dragging if clicking on interactive elements
    const target = e.target as HTMLElement;
    const interactiveElements = ['BUTTON', 'A', 'INPUT', 'SELECT'];
    const interactiveClasses = ['.action-button', '.order-link'];
    
    if (interactiveElements.includes(target.tagName) || 
        interactiveClasses.some(cls => target.closest(cls))) {
      return;
    }

    this.stopMomentumAnimation();
    this.startDrag(e.pageX - this.tableScrollWrapper.nativeElement.offsetLeft);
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
    const interactiveElements = ['BUTTON', 'A', 'INPUT', 'SELECT'];
    const interactiveClasses = ['.action-button', '.order-link'];
    
    if (interactiveElements.includes(target.tagName) || 
        interactiveClasses.some(cls => target.closest(cls))) {
      return;
    }

    this.stopMomentumAnimation();
    this.startDrag(e.touches[0].pageX - this.tableScrollWrapper.nativeElement.offsetLeft);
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

  private startDrag(startX: number): void {
    this.isDragging = true;
    this.startX = startX;
    this.lastX = startX;
    this.scrollLeft = this.tableScrollWrapper.nativeElement.scrollLeft;
    this.velocityX = 0;
    this.lastMoveTime = Date.now();
    this.tableScrollWrapper.nativeElement.style.cursor = 'grabbing';
    this.tableScrollWrapper.nativeElement.style.userSelect = 'none';
  }

  onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm = target.value;
    this.currentPage = 1;
    this.loadOrders();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.currentPage = 1;
    this.loadOrders();
  }

  onLocationChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.currentLocation = target.value;
    // Implement location filter logic
  }

  onFilter(): void {
    this.showFilterModal = true;
  }

  closeFilterModal(): void {
    this.showFilterModal = false;
  }

  clearFilters(): void {
    this.filters = this.getDefaultFilters();
  }

  private getDefaultFilters(): OrderFilters {
    return {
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
    if (!this.totalItems || this.totalItems === 0) {
      return 1;
    }
    return Math.ceil(this.totalItems / this.itemsPerPage);
  }

  // Pagination methods
  onPageChange(page: number): void {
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


  // Dropdown methods
  toggleDropdown(event: Event, orderId: string): void {
    event.stopPropagation();
    
    if (this.openDropdownId === orderId) {
      this.closeDropdown();
    } else {
      this.openDropdown(event, orderId);
    }
  }

  private closeDropdown(): void {
    this.openDropdownId = null;
    this.selectedOrderForDropdown = null;
  }

  private openDropdown(event: Event, orderId: string): void {
    this.openDropdownId = orderId;
    this.selectedOrderForDropdown = this.orders.find(order => order.id === orderId) || null;
    
    // Position the dropdown correctly
    setTimeout(() => {
      const button = event.target as HTMLElement;
      const dropdown = document.querySelector('.dropdown-menu') as HTMLElement;
      if (button && dropdown) {
        const rect = button.getBoundingClientRect();
        dropdown.style.top = `${rect.bottom + 5}px`;
        dropdown.style.left = `${rect.right - dropdown.offsetWidth}px`;
      }
    }, 0);
  }

  viewOrder(order: Order): void {
    this.closeDropdown();
    this.selectedOrder = order;
    this.showOrderDetailsModal = true;
  }

  cancelOrder(order: Order): void {
    this.closeDropdown();
    this.orderToCancel = order;
    this.showCancelOrderModal = true;
  }

  onCancelOrderConfirm(data: { order: Order; reason: string; action?: string }): void {
    if (data.action === 'book-again') {
      this.showAddOrderModal = true;
    } else {
      this.messageService.add({
        severity: 'success',
        summary: 'Order Cancelled',
        detail: `Order ${data.order.orderId} has been cancelled successfully.`
      });
    }
    
    this.loadOrders();
    this.closeCancelOrderModal();
  }

  closeCancelOrderModal(): void {
    this.showCancelOrderModal = false;
    this.orderToCancel = null;
  }

  // Close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    
    if (!target.closest('.actions')) {
      this.closeDropdown();
    }
    
    if (!target.closest('.status-header')) {
      this.showStatusFilterModal = false;
    }
    
    if (!target.closest('.wash-type-header')) {
      this.showWashTypeFilterModal = false;
    }
  }

  // Sorting functionality
  sortByOrderId(): void {
    if (this.sortColumn === 'orderId') {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = 'orderId';
      this.sortDirection = 'asc';
    }

    this.orders = this.ordersService.sortOrdersByOrderId(this.orders, this.sortDirection);
  }

  sortByDateTime(): void {
    this.sortColumn = 'dateTime';
    this.sortDirection = 'asc';
    this.orders = this.ordersService.sortOrdersByDateTime(this.orders, this.sortDirection);
  }

  getSortIcon(column: string): string {
    if (this.sortColumn === column) {
      const iconMap: Record<string, string> = {
        'orderId': '/assets/images/numberical_sort.png',
        'dateTime': '/assets/images/time_sort_ascending.png'
      };
      return iconMap[column] || '/assets/images/tabler_arrows_sort.png';
    }
    return '/assets/images/tabler_arrows_sort.png';
  }

  // Status filter methods
  onStatusFilter(event: Event): void {
    this.statusFilters = { ...this.appliedStatusFilters };
    this.showStatusFilterModal = true;
    this.positionModal(event, '.status-header', '.status-filter-modal');
  }

  closeStatusFilterModal(): void {
    this.showStatusFilterModal = false;
    this.statusFilters = { ...this.appliedStatusFilters };
  }

  clearStatusFilters(): void {
    this.statusFilters = this.getDefaultStatusFilters();
  }

  private getDefaultStatusFilters(): StatusFilters {
    return {
      completed: false,
      inProgress: false,
      scheduled: false,
      cancelled: false,
      pending: false
    };
  }

  applyStatusFilters(): void {
    this.appliedStatusFilters = { ...this.statusFilters };
    this.showStatusFilterModal = false;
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
  onWashTypeFilter(event: Event): void {
    this.washTypeFilters = { ...this.appliedWashTypeFilters };
    this.showWashTypeFilterModal = true;
    this.positionModal(event, '.wash-type-header', '.wash-type-filter-modal');
  }

  closeWashTypeFilterModal(): void {
    this.showWashTypeFilterModal = false;
    this.washTypeFilters = { ...this.appliedWashTypeFilters };
  }

  clearWashTypeFilters(): void {
    this.washTypeFilters = this.getDefaultWashTypeFilters();
  }

  private getDefaultWashTypeFilters(): WashTypeFilters {
    return {
      singleWash: false,
      unlimitedWash: false
    };
  }

  private positionModal(event: Event, headerSelector: string, modalSelector: string): void {
    setTimeout(() => {
      const header = (event.target as HTMLElement).closest(headerSelector) as HTMLElement;
      const modal = document.querySelector(modalSelector) as HTMLElement;
      
      if (header && modal) {
        const rect = header.getBoundingClientRect();
        modal.style.top = `${rect.bottom + 5}px`;
        modal.style.left = `${rect.right}px`;
      }
    }, 0);
  }

  applyWashTypeFilters(): void {
    this.appliedWashTypeFilters = { ...this.washTypeFilters };
    this.showWashTypeFilterModal = false;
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
  openOrderDetails(order: Order): void {
    this.selectedOrder = order;
    this.showOrderDetailsModal = true;
  }

  closeOrderDetails(): void {
    this.showOrderDetailsModal = false;
    this.selectedOrder = null;
  }

  onOrderCancelled(_cancelledOrder: Order): void {
    this.loadOrders();
    this.closeOrderDetails();
  }

  canCancelOrder(order: Order): boolean {
    return OrderUtils.canBeCancelled(order);
  }

  canShowActions(_order: Order): boolean {
    return true;
  }

  // Prevent text selection during horizontal scrolling
  @HostListener('mousedown', ['$event'])
  onMouseDown(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const tableWrapper = target.closest('.table-scroll-wrapper');
    
    if (tableWrapper) {
      tableWrapper.classList.add('dragging');
      document.addEventListener('mouseup', this.onMouseUp.bind(this), { once: true });
      document.addEventListener('mouseleave', this.onMouseUp.bind(this), { once: true });
    }
  }

  @HostListener('touchstart', ['$event'])
  onTouchStart(event: TouchEvent): void {
    const target = event.target as HTMLElement;
    const tableWrapper = target.closest('.table-scroll-wrapper');
    
    if (tableWrapper) {
      tableWrapper.classList.add('dragging');
      document.addEventListener('touchend', this.onTouchEnd.bind(this), { once: true });
    }
  }

  onMouseUp(): void {
    const tableWrapper = document.querySelector('.table-scroll-wrapper');
    if (tableWrapper) {
      tableWrapper.classList.remove('dragging');
    }
  }

  onTouchEnd(): void {
    const tableWrapper = document.querySelector('.table-scroll-wrapper');
    if (tableWrapper) {
      tableWrapper.classList.remove('dragging');
    }
  }
}