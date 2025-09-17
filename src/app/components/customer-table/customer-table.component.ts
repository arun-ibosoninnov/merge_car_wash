import { Component, OnInit, Input, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { PaginatorModule } from 'primeng/paginator';
import { DropdownModule } from 'primeng/dropdown';
import { OverlayPanelModule, OverlayPanel } from 'primeng/overlaypanel';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CalendarModule } from 'primeng/calendar';
import { CustomerService, CustomerListParams } from '../../services/customer.service';
import { CustomerDetailsModalComponent } from '../customer-details-modal/customer-details-modal.component';

export interface Customer {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  contact: string;
  type: string;
  license_plate: string;
  customer_status: string;
  created_at: string;
  updated_at: string;
  vehicle: any;
  // Computed fields for display
  name?: string; // Computed full name for display
  initials?: string;
  vehicles?: string;
  licensePlates?: string;
  numberOfVisits?: number;
  revenue?: string;
  lastVisit?: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
}

@Component({
  selector: 'app-customer-table',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, TagModule, ButtonModule, PaginatorModule, DropdownModule, OverlayPanelModule, CheckboxModule, RadioButtonModule, CalendarModule, CustomerDetailsModalComponent],
  templateUrl: './customer-table.component.html',
  styleUrls: ['./customer-table.component.scss']
})
export class CustomerTableComponent implements OnInit {
  @Input() customers: Customer[] = [];
  @ViewChild('customerTypeFilterPanel') customerTypeFilterPanel!: OverlayPanel;
  @ViewChild('statusFilterPanel') statusFilterPanel!: OverlayPanel;
  @ViewChild('lastVisitFilterPanel') lastVisitFilterPanel!: OverlayPanel;
  
  loading = false;
  // Array of skeleton placeholder rows (length controls number of shimmer rows)
  skeletonRows: Array<{ __skeleton: true; id: number }> = Array.from({ length: 5 }, (_, i) => ({ __skeleton: true, id: i }));
  selectedCustomer: Customer | null = null;
  showCustomerModal = false;
  
  // Local copy for client-side sorting
  sortedCustomers: Customer[] = [];
  originalCustomers: Customer[] = [];
  
  // Filter state
  isCustomerTypeFilterOpen = false;
  selectedCustomerTypes: string[] = [];
  isStatusFilterOpen = false;
  selectedStatuses: string[] = [];
  isLastVisitFilterOpen = false;
  selectedLastVisitFilter: string = '';
  customStartDate: Date | null = null;
  customEndDate: Date | null = null;
  searchText: string = '';
  
  // Filter options
  customerTypeOptions = [
    { label: 'Regular', value: 'regular' },
    { label: 'Fleet', value: 'fleet' }
  ];
  
  statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ];
  
  lastVisitOptions = [
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'This Week', value: 'this_week' },
    { label: 'Last 7 Days', value: 'last_7_days' },
    { label: 'This Month', value: 'this_month' },
    { label: 'Last Month', value: 'last_month' },
    { label: 'This Year', value: 'this_year' },
    { label: 'Custom', value: 'custom' }
  ];
  
  // Pagination properties
  pagination: PaginationInfo = {
    page: 1,
    limit: 5,
    total: 0
  };

  // Rows per page options for dropdown
  rowsPerPageOptions = [
    { label: '5', value: 5 },
    { label: '10', value: 10 },
    { label: '20', value: 20 },
   
  ];

  // Math reference for template
  Math = Math;

  // Helper method to check if search or filters are active
  get hasActiveSearchOrFilters(): boolean {
    return !!(
      this.searchText?.trim() ||
      this.selectedCustomerTypes?.length > 0 ||
      this.selectedStatuses?.length > 0 ||
      this.selectedLastVisitFilter ||
      this.filters.search ||
      this.filters.type ||
      this.filters.customer_status ||
      this.filters.start_date ||
      this.filters.end_date
    );
  }

  // Get empty state configuration based on whether search/filters are active
  get emptyStateConfig() {
    if (this.hasActiveSearchOrFilters) {
      return {
        image: 'assets/images/package/Illustrations.svg',
        title: 'No Results Found',
        description: 'Try adjusting your search terms or filters to find what you\'re looking for.'
      };
    } else {
      return {
        image: 'assets/images/empty-state-illustration.svg',
        title: 'No Customers Found',
        description: 'There are no customer records available yet.'
      };
    }
  }
  
  // Sorting state
  currentSortField: string | null = 'name'; // Default to name column
  currentSortOrder: 'asc' | 'desc' | null = 'asc'; // Default to ascending (A-Z)
  
  // Current filters
  filters: CustomerListParams = {
    page: 1,
    limit: 5
  };
  
  constructor(private customerService: CustomerService) {}

  ngOnInit() {
    this.loadCustomers();
  }

  loadCustomers(params?: CustomerListParams) {
    this.loading = true;
    
    // Merge with current filters if params provided
    if (params) {
      this.filters = { ...this.filters, ...params };
    }
    // Prepare skeleton rows count based on the target page size
    {
      const count = this.filters.limit || this.pagination.limit || 5;
      this.skeletonRows = Array.from({ length: count }, (_, i) => ({ __skeleton: true, id: i }));
    }
    
    this.customerService.getCustomers(this.filters).subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.customers = response.data.customer.map((customer: any) => this.transformCustomer(customer));
          this.originalCustomers = [...this.customers]; // Keep original copy
          this.applySorting(); // Apply default sorting
          
          // Update pagination info from API response
          if (response.data.pagination) {
            this.pagination = {
              page: response.data.pagination.page,
              limit: response.data.pagination.limit,
              total: response.data.pagination.total
            };
          }
          
          console.log('Customers loaded:', this.customers);
          console.log('Pagination info:', this.pagination);
        }
        this.loading = false;
        // Adjust skeleton rows to match current page size
        {
          const count = this.pagination.limit || 5;
          this.skeletonRows = Array.from({ length: count }, (_, i) => ({ __skeleton: true, id: i }));
        }
      },
      error: (error) => {
        console.error('Error loading customers:', error);
        this.loading = false;
        {
          const count = this.pagination.limit || 5;
          this.skeletonRows = Array.from({ length: count }, (_, i) => ({ __skeleton: true, id: i }));
        }
      }
    });
  }

  private transformCustomer(customer: any): Customer {
    const fullName = this.getFullName(customer.first_name, customer.last_name);
    return {
      ...customer,
      name: fullName, // Computed full name for display
      initials: this.getInitials(customer.first_name, customer.last_name),
      vehicles: customer.vehicle ? this.formatVehicles(customer.vehicle) : 'No vehicle',
      licensePlates: customer.license_plate || 'N/A',
      numberOfVisits: customer.visit_count || 0, // Mock data - replace with real data
      revenue:  customer.revenue || 0, // Mock data - replace with real data
      lastVisit: this.formatDate(customer.updated_at || customer.created_at)
    };
  }

  private getFullName(firstName: string, lastName: string | null): string {
    if (!firstName) return '';
    if (!lastName) return firstName;
    return `${firstName} ${lastName}`;
  }

  private getInitials(firstName: string, lastName: string | null): string {
    let initials = '';
    
    if (firstName) {
      initials += firstName.charAt(0).toUpperCase();
    }
    
    if (lastName) {
      initials += lastName.charAt(0).toUpperCase();
    }
    
    // If we only have firstName and no lastName, take first two characters of firstName
    if (!lastName && firstName.length > 1) {
      initials = firstName.substring(0, 2).toUpperCase();
    }
    
    return initials || '??';
  }

  private formatVehicles(vehicle: any): string {
    if (!vehicle) return 'No vehicle';
    // Show vehicle make if available
    return vehicle.make || 'Vehicle';
  }

  private formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    });
  }

  getCustomerTypeClass(type: string): string {
    switch (type.toLowerCase()) {
      case 'regular':
        return 'regular';
      case 'fleet':
        return 'fleet';
     
      default:
        return 'regular';
    }
  }

  getStatusClass(status: string): string {
    return status.toLowerCase() === 'active' ? 'active' : 'inactive';
  }

  refreshTable() {
    this.loadCustomers();
  }

  onCustomerNameClick(customer: Customer) {
    this.selectedCustomer = customer;
    this.showCustomerModal = true;
  }

  onCloseModal() {
    this.showCustomerModal = false;
    this.selectedCustomer = null;
  }

  onCustomerStatusUpdated() {
    // Refresh the customer list to reflect the status change
    this.loadCustomers();
  }

  onCustomerUpdated() {
    // Refresh the customer list to reflect any customer data changes
    this.loadCustomers();
  }

  // Pagination event handlers
  onPageChange(event: any) {
    this.filters.page = event.page + 1; // PrimeNG uses 0-based index, API uses 1-based
    this.filters.limit = event.rows;
    this.loadCustomers();
  }

  onPageSizeChange(event: any) {
    this.filters.limit = event.value;
    this.filters.page = 1; // Reset to first page when changing page size
    this.loadCustomers();
  }

  onRowsPerPageChange(event: any) {
    this.filters.limit = event.value;
    this.filters.page = 1; // Reset to first page when changing rows per page
    this.loadCustomers();
  }

  // Helper methods for pagination
  get totalRecords(): number {
    return this.pagination.total;
  }

  get currentPage(): number {
    return this.pagination.page - 1; // Convert to 0-based for PrimeNG
  }

  get rowsPerPage(): number {
    return this.pagination.limit;
  }

  set rowsPerPage(value: number) {
    this.pagination.limit = value;
  }
  
  // Customer Type Filter Methods
  toggleCustomerTypeFilter(event: Event) {
    this.isCustomerTypeFilterOpen = !this.isCustomerTypeFilterOpen;
    this.customerTypeFilterPanel.toggle(event);
  }
  
  applyCustomerTypeFilter() {
    // Update filters with selected customer types
    // If both customer types are selected (all options), don't apply filter
    if (this.selectedCustomerTypes.length > 0 && this.selectedCustomerTypes.length < this.customerTypeOptions.length) {
      this.filters.type = this.selectedCustomerTypes.join(',');
    } else {
      delete this.filters.type;
    }
    
    // Reset to first page when applying filters
    this.filters.page = 1;
    
    this.loadCustomers();
    this.isCustomerTypeFilterOpen = false;
    this.customerTypeFilterPanel.hide();
  }
  
  clearCustomerTypeFilter() {
    this.selectedCustomerTypes = [];
    delete this.filters.type;
    this.filters.page = 1;
    this.loadCustomers();
    this.isCustomerTypeFilterOpen = false;
    this.customerTypeFilterPanel.hide();
  }
  
  get hasCustomerTypeFilterValues(): boolean {
    return this.selectedCustomerTypes.length > 0;
  }
  
  // Status Filter Methods
  toggleStatusFilter(event: Event) {
    this.isStatusFilterOpen = !this.isStatusFilterOpen;
    this.statusFilterPanel.toggle(event);
  }
  
  applyStatusFilter() {
    // Update filters with selected statuses
    // If both statuses are selected (all options), don't apply filter
    if (this.selectedStatuses.length > 0 && this.selectedStatuses.length < this.statusOptions.length) {
      this.filters.customer_status = this.selectedStatuses.join(',');
    } else {
      delete this.filters.customer_status;
    }
    
    // Reset to first page when applying filters
    this.filters.page = 1;
    
    this.loadCustomers();
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
  }
  
  clearStatusFilter() {
    this.selectedStatuses = [];
    delete this.filters.customer_status;
    this.filters.page = 1;
    this.loadCustomers();
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
  }
  
  get hasStatusFilterValues(): boolean {
    return this.selectedStatuses.length > 0;
  }
  
  // Last Visit Filter Methods
  toggleLastVisitFilter(event: Event) {
    this.isLastVisitFilterOpen = !this.isLastVisitFilterOpen;
    this.lastVisitFilterPanel.toggle(event);
  }
  
  applyLastVisitFilter() {
    // Handle custom date range
    if (this.selectedLastVisitFilter === 'custom') {
      if (this.customStartDate && this.customEndDate) {
        this.filters.start_date = this.formatDateForAPI(this.customStartDate);
        this.filters.end_date = this.formatDateForAPI(this.customEndDate);
      }
    } else if (this.selectedLastVisitFilter) {
      // Handle predefined filters - calculate actual dates
      const dateRange = this.calculateDateRange(this.selectedLastVisitFilter);
      if (dateRange) {
        this.filters.start_date = this.formatDateForAPI(dateRange.startDate);
        this.filters.end_date = this.formatDateForAPI(dateRange.endDate);
      }
    } else {
      // Clear all last visit filters
      delete this.filters.start_date;
      delete this.filters.end_date;
    }
    
    // Reset to first page when applying filters
    this.filters.page = 1;
    
    this.loadCustomers();
    this.isLastVisitFilterOpen = false;
    this.lastVisitFilterPanel.hide();
  }
  
  clearLastVisitFilter() {
    this.selectedLastVisitFilter = '';
    this.customStartDate = null;
    this.customEndDate = null;
    delete this.filters.start_date;
    delete this.filters.end_date;
    this.filters.page = 1;
    this.loadCustomers();
    this.isLastVisitFilterOpen = false;
    this.lastVisitFilterPanel.hide();
  }
  
  get hasLastVisitFilterValues(): boolean {
    return !!this.selectedLastVisitFilter || !!(this.filters.start_date && this.filters.end_date);
  }
  
  get isCustomDateRange(): boolean {
    return this.selectedLastVisitFilter === 'custom';
  }
  
  private formatDateForAPI(date: Date): string {
    return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
  }
  
  private calculateDateRange(filterType: string): { startDate: Date; endDate: Date } | null {
    const today = new Date();
    const startDate = new Date();
    const endDate = new Date();
    
    switch (filterType) {
      case 'today':
        // Both dates set to today at 23:59:59
        startDate.setHours(23, 59, 59, 999);
        endDate.setHours(23, 59, 59, 999);
        break;
        
      case 'yesterday':
        // Both dates set to yesterday at 23:59:59
        startDate.setDate(today.getDate() - 1);
        startDate.setHours(23, 59, 59, 999);
        endDate.setDate(today.getDate() - 1);
        endDate.setHours(23, 59, 59, 999);
        break;
        
      case 'this_week':
        // Set to current week: Monday to Sunday
        const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
        const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Convert to Monday-based week
        
        startDate.setDate(today.getDate() - daysFromMonday); // Start of week (Monday)
        startDate.setHours(0, 0, 0, 0);
        
        endDate.setDate(today.getDate() + (6 - daysFromMonday)); // End of week (Sunday)
        endDate.setHours(23, 59, 59, 999);
        break;
        
      case 'last_7_days':
        // Set to last 7 days: 7 days ago to today
        startDate.setDate(today.getDate() - 6); // 7 days ago (including today = 7 days total)
        startDate.setHours(0, 0, 0, 0);
        endDate.setHours(23, 59, 59, 999); // End of today
        break;
        
      case 'this_month':
        // Set to current month: 1st day to last day
        startDate.setFullYear(today.getFullYear(), today.getMonth(), 1); // 1st day of current month
        startDate.setHours(0, 0, 0, 0);
        
        // Last day of current month
        endDate.setFullYear(today.getFullYear(), today.getMonth() + 1, 0); // Setting day to 0 gets last day of current month
        endDate.setHours(23, 59, 59, 999);
        break;
        
      case 'last_month':
        // Set to previous month: 1st day to last day
        const prevMonth = today.getMonth() - 1;
        const prevYear = prevMonth < 0 ? today.getFullYear() - 1 : today.getFullYear();
        const adjustedMonth = prevMonth < 0 ? 11 : prevMonth;
        
        startDate.setFullYear(prevYear, adjustedMonth, 1); // 1st day of previous month
        startDate.setHours(0, 0, 0, 0);
        
        // Last day of previous month
        endDate.setFullYear(prevYear, adjustedMonth + 1, 0); // Setting day to 0 gets last day of previous month
        endDate.setHours(23, 59, 59, 999);
        break;
        
      case 'this_year':
        // Set to current year: January 1st to December 31st
        startDate.setFullYear(today.getFullYear(), 0, 1); // January 1st of current year
        startDate.setHours(0, 0, 0, 0);
        endDate.setFullYear(today.getFullYear(), 11, 31); // December 31st of current year
        endDate.setHours(23, 59, 59, 999);
        break;
        
      default:
        return null;
    }
    
    return { startDate, endDate };
  }
  
  // Search Methods
  onSearchInput(event: any) {
    const searchTerm = event.target.value.trim();
    this.searchText = searchTerm;
    this.applySearch(searchTerm);
  }
  
  applySearch(searchTerm: string) {
    if (searchTerm) {
      this.filters.search = searchTerm;
    } else {
      delete this.filters.search;
    }
    
    // Reset to first page when searching
    this.filters.page = 1;
    this.loadCustomers();
  }
  
  clearSearch() {
    this.searchText = '';
    delete this.filters.search;
    this.filters.page = 1;
    this.loadCustomers();
  }
  
  // Custom sorting methods
  onCustomSort(field: string) {
    if (this.currentSortField === field) {
      // Toggle sort order: asc -> desc -> asc (no null state, always sort)
      this.currentSortOrder = this.currentSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      // New field - start with ascending
      this.currentSortField = field;
      this.currentSortOrder = 'asc';
    }
    
    // Apply client-side sorting
    this.applySorting();
  }
  
  // Apply sorting to the customers array
  applySorting() {
    if (!this.currentSortField || !this.currentSortOrder) {
      this.customers = [...this.originalCustomers];
      return;
    }
    
    this.customers = [...this.originalCustomers].sort((a, b) => {
      let aValue: any;
      let bValue: any;
      
      // Get values based on sort field
      switch (this.currentSortField) {
        case 'name':
          aValue = a.name?.toLowerCase() || '';
          bValue = b.name?.toLowerCase() || '';
          break;
        case 'type':
          aValue = a.type?.toLowerCase() || '';
          bValue = b.type?.toLowerCase() || '';
          break;
        case 'lastVisit':
          aValue = new Date(a.updated_at || a.created_at);
          bValue = new Date(b.updated_at || b.created_at);
          break;
        case 'customer_status':
          aValue = a.customer_status?.toLowerCase() || '';
          bValue = b.customer_status?.toLowerCase() || '';
          break;
        default:
          return 0;
      }
      
      // Compare values
      let comparison = 0;
      if (aValue < bValue) {
        comparison = -1;
      } else if (aValue > bValue) {
        comparison = 1;
      }
      
      // Apply sort order
      return this.currentSortOrder === 'desc' ? -comparison : comparison;
    });
  }
  
  getSortState(field: string): string {
    if (this.currentSortField === field) {
      return this.currentSortOrder || 'none';
    }
    return 'none';
  }
  
  getSortIcon(field: string): string {
    const sortState = this.getSortState(field);
    
    switch (sortState) {
      case 'asc':
        return 'assets/images/package/tabler_arrows-sort.svg'; // A to Z
      case 'desc':
        return 'assets/images/customer/sort-descending-letters.svg'; // Z to A
      default:
        return 'assets/images/package/tabler_arrows-sort.svg'; // Default state
    }
  }
} 