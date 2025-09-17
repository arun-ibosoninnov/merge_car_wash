import { Component, OnInit, HostListener, Input, OnChanges, SimpleChanges, ViewChild, OnDestroy, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { PaginatorModule } from 'primeng/paginator';
import { DropdownModule } from 'primeng/dropdown';
import { OverlayPanelModule, OverlayPanel } from 'primeng/overlaypanel';
import { CheckboxModule } from 'primeng/checkbox';
import { ActivatedRoute, Router } from '@angular/router';
import { AppointmentService } from '../../services/appointment.service';
import { Appointment, GetAppointmentsParams } from '../../models/appointment.model';
import { AppointmentDetailsModalComponent } from '../appointment-details-modal/appointment-details-modal.component';
import { FilterOptions } from '../appointments-filter-modal/appointments-filter-modal.component';
import { CancelAppointmentModalComponent } from '../cancel-appointment-modal/cancel-appointment-modal.component';
import { CancellationReasonModalComponent } from '../cancellation-reason-modal/cancellation-reason-modal.component';
import { CancellationSuccessModalComponent } from '../cancellation-success-modal/cancellation-success-modal.component';
import { CancellationErrorModalComponent } from '../cancellation-error-modal/cancellation-error-modal.component';
import { RescheduleAppointmentModalComponent } from '../reschedule-appointment-modal/reschedule-appointment-modal.component';
import { MarkCompleteModalComponent } from '../mark-complete-modal/mark-complete-modal.component';
import { ProfileService } from '../../services/profile.service';
import { PackageService } from '../../services/package.service';
import { ApiService } from '../../services/api.service';
import { forkJoin, firstValueFrom, Subscription } from 'rxjs';

@Component({
  selector: 'app-appointments-table',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    TagModule,
    TooltipModule,
    PaginatorModule,
    DropdownModule,
    OverlayPanelModule,
    CheckboxModule,
    AppointmentDetailsModalComponent,
    CancelAppointmentModalComponent,
    CancellationReasonModalComponent,
    CancellationSuccessModalComponent,
    CancellationErrorModalComponent,
    RescheduleAppointmentModalComponent,
    MarkCompleteModalComponent
  ],
  templateUrl: './appointments-table.component.html',
  styleUrl: './appointments-table.component.scss'
})
export class AppointmentsTableComponent implements OnInit, OnChanges, OnDestroy {
  @Input() activeFilters: FilterOptions | null = null;
  @Input() searchTerm: string = '';
  @Input() currentLocation: string = '';
  @Input() selectedLocationLabels: string[] = [];
  @Input() activeNav: 'today' | 'upcoming' | 'past' = 'today';
  @Input() showAddButton: boolean = true;
  @Output() addNewAppointment = new EventEmitter<void>();
  @Output() createAnotherAppointment = new EventEmitter<void>();

  appointments: Appointment[] = [];
  loading: boolean = false;
  showDropdown: boolean = false;
  selectedAppointment: Appointment | null = null;
  dropdownPosition = { top: 0, left: 0 };

  // For modal
  isModalVisible = false;
  selectedAppointmentForModal: Appointment | null = null;

  // For cancel modals
  isCancelModalVisible = false;
  isCancellationReasonModalVisible = false;
  isCancellationSuccessModalVisible = false;
  isCancellationErrorModalVisible = false;
  appointmentToCancel: Appointment | null = null;

  // For reschedule modal
  isRescheduleModalVisible = false;
  appointmentToReschedule: Appointment | null = null;

  // For mark complete modal
  isMarkCompleteModalVisible = false;
  appointmentToMarkComplete: Appointment | null = null;

  // Pagination properties
  currentPage: number = 0; // PrimeNG uses 0-based indexing
  rowsPerPage: number = 5;
  totalRecords: number = 0;
  
  // Rows per page options for dropdown
  rowsPerPageOptions = [
    { label: '5', value: 5 },
    { label: '10', value: 10 },
    { label: '20', value: 20 }
  ];

  // Math reference for template
  Math = Math;

  // Helper method to check if search or filters are active
  get hasActiveSearchOrFilters(): boolean {
    return !!(
      this.searchTerm?.trim() ||
      this.activeFilters ||
      this.appliedServiceFilter.length > 0 ||
      this.appliedStatusFilter.length > 0 ||
      this.appliedEmployeeFilter.length > 0 ||
      this.appliedLocationFilter.length > 0 ||
      this.selectedLocationLabels.length > 0
    );
  }

  // Get empty state configuration based on whether search/filters are active
  get emptyStateConfig() {
    if (this.hasActiveSearchOrFilters) {
      return {
        image: 'assets/images/package/Illustrations.svg',
        title: 'No Results Found',
        description: 'Please try again or modify your search or filters.',
        showAddButton: false
      };
    } else {
      return {
        image: 'assets/images/package/Illustrations.svg',
        title: 'No appointments to show',
        description: 'Start adding appointments to track all order appointments here.',
        showAddButton: this.showAddButton
      };
    }
  }

  // Sorting state
  currentSortField: string | null = 'appointment_code'; // Default to id column
  currentSortOrder: 'asc' | 'desc' | null = 'asc'; // Default to ascending

  // Service filter properties
  @ViewChild('serviceFilterPanel') serviceFilterPanel!: OverlayPanel;
  isServiceFilterOpen: boolean = false;
  serviceOptions: { label: string; value: string }[] = [];
  selectedServices: string[] = [];
  appliedServiceFilter: string[] = [];
  originalAppointments: Appointment[] = []; // Store original data for filtering

  // Status filter properties
  @ViewChild('statusFilterPanel') statusFilterPanel!: OverlayPanel;
  isStatusFilterOpen: boolean = false;
  statusOptions: { label: string; value: string }[] = [
    { label: 'Completed', value: 'completed' },
    { label: 'Confirmed', value: 'confirmed' },
    { label: 'Pending', value: 'pending' },
    { label: 'Canceled', value: 'canceled' }
  ];
  selectedStatuses: string[] = [];
  appliedStatusFilter: string[] = [];

  // Employee filter properties
  @ViewChild('employeeFilterPanel') employeeFilterPanel!: OverlayPanel;
  isEmployeeFilterOpen: boolean = false;
  employeeOptions: { label: string; value: string }[] = [];
  selectedEmployees: string[] = [];
  appliedEmployeeFilter: string[] = [];

  // Location filter properties
  @ViewChild('locationFilterPanel') locationFilterPanel!: OverlayPanel;
  isLocationFilterOpen: boolean = false;
  locationOptions: { label: string; value: string }[] = [];
  selectedLocations: string[] = [];
  appliedLocationFilter: string[] = [];

  // Subscription management
  private packageSubscription: Subscription | null = null;
  private employeeSubscription: Subscription | null = null;
  private locationSubscription: Subscription | null = null;
  private routeSubscription: Subscription = new Subscription();

  constructor(
    private appointmentService: AppointmentService,
    private profileService: ProfileService,
    private packageService: PackageService,
    private apiService: ApiService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('🏁 AppointmentsTable ngOnInit - Initial load');
    this.loadAppointments();

    // Check for appointmentId in URL parameters
    this.routeSubscription = this.route.queryParams.subscribe(params => {
      if (params['appointmentId']) {
        console.log('🔍 Appointment ID found in URL:', params['appointmentId']);
        this.loadAppointmentById(params['appointmentId']);
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Reload appointments when filters, search, location, or nav changes
    console.log('🔄 AppointmentsTable ngOnChanges triggered:', changes);
    
    if (changes['activeFilters']) {
      console.log('📝 Active filters changed:', {
        previousValue: changes['activeFilters'].previousValue,
        currentValue: changes['activeFilters'].currentValue
      });
    }
    
    if (changes['activeNav']) {
      console.log('📅 Active navigation changed:', {
        previousValue: changes['activeNav'].previousValue,
        currentValue: changes['activeNav'].currentValue
      });
    }
    
    if (changes['activeFilters'] || changes['searchTerm'] || changes['currentLocation'] || changes['selectedLocationLabels'] || changes['activeNav']) {
      console.log('🚀 Reloading appointments due to filter/search/nav changes...');
      this.currentPage = 0; // Reset to first page when filters change
      this.appliedServiceFilter = []; // Clear service filter when other filters change
      this.appliedStatusFilter = []; // Clear status filter when other filters change
      this.appliedEmployeeFilter = []; // Clear employee filter when other filters change
      this.appliedLocationFilter = []; // Clear location filter when other filters change
      this.loadAppointments();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.showDropdown) {
      const target = event.target as HTMLElement;
      if (!target.closest('.custom-dropdown-menu') && !target.closest('.menu-btn')) {
        this.closeDropdown();
      }
    }
  }

  loadAppointments(): void {
    this.loading = true;
    
    // Build API parameters
    const params: any = {
      page: this.currentPage + 1, // API is 1-based
      limit: this.rowsPerPage
    };

    // Add search term if provided
    if (this.searchTerm && this.searchTerm.trim()) {
      params.search = this.searchTerm.trim();
    }

    // Add date filter based on activeNav
    this.addDateFilter(params);

    // Add location filter if selected
    if (this.selectedLocationLabels && this.selectedLocationLabels.length > 0) {
      this.addLocationFilter(params);
    }

    // Add filters if active
    if (this.activeFilters) {
      // Map filter arrays to API parameters (this will handle the API call)
      this.mapFiltersToApiParams(params);
    } else {
      // No modal filters, call API directly
      this.callAppointmentAPI(params);
    }
  }

  private addDateFilter(params: any): void {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD format
    
    switch (this.activeNav) {
      case 'today':
        // Filter for appointments scheduled for today
        params.start_date = todayStr;
        params.end_date = todayStr;
        console.log('📅 Today filter applied:', { start_date: todayStr, end_date: todayStr });
        break;
      case 'upcoming':
        // Filter for appointments scheduled after today
        params.start_date = todayStr;
        console.log('📅 Upcoming filter applied: from', todayStr);
        break;
      case 'past':
        // Filter for appointments scheduled before today
        params.end_date = todayStr;
        console.log('📅 Past filter applied: until', todayStr);
        break;
      default:
        // No date filter applied
        console.log('📅 No date filter applied');
        break;
    }
  }

  private addLocationFilter(params: any): void {
    try {
      // Get current locations from the profile service
      const currentLocations = (this.profileService.locations$ as any).source?.value || [];
      
      // Find the selected location by ID and get its branch name
      const selectedLocation = currentLocations.find((loc: any) => loc.id === this.currentLocation);
      
      if (selectedLocation && selectedLocation.branch) {
        params.branch = selectedLocation.branch;
        console.log('📍 Location filter applied:', {
          locationId: this.currentLocation,
          branchName: selectedLocation.branch
        });
      } else {
        console.warn('⚠️ Could not find location branch name for ID:', this.currentLocation);
        // If locations are not loaded yet, try to load them and retry
        if (currentLocations.length === 0) {
          console.log('🔄 Locations not loaded yet, loading locations...');
          this.profileService.loadLocations();
        }
      }
    } catch (error) {
      console.error('❌ Error applying location filter:', error);
    }
  }

  private mapFiltersToApiParams(params: any): void {
    if (!this.activeFilters) return;

    console.log('🎯 Mapping filters to API params:', this.activeFilters);

    // Get current data from observables to map IDs to names
    let currentLocations: any[] = [];
    let currentPackages: any[] = [];
    
    try {
      currentLocations = (this.profileService.locations$ as any).source?.value || [];
      currentPackages = (this.packageService.packages$ as any).source?.value || [];
    } catch (error) {
      console.warn('⚠️ Could not access service data for filter mapping:', error);
    }
    
    console.log('📍 Available locations for mapping:', currentLocations);
    console.log('📦 Available packages for mapping:', currentPackages);

    // Map appointment statuses
    if (this.activeFilters.statuses.length > 0) {
      params.appointment_status = this.activeFilters.statuses.join(',');
    }

    // Map employee IDs to names
    if (this.activeFilters.employees.length > 0) {
      console.log('👥 Selected employee IDs:', this.activeFilters.employees);
      this.mapEmployeeIdsToNames(this.activeFilters.employees).then(employeeNames => {
        // if (employeeNames.length > 0) {
          params.employee_name = employeeNames.join(',');
          console.log('👥 Mapped employee names:', employeeNames);
          
          // Re-call the API with the updated params including employee names
          this.callAppointmentAPI(params);
        // }
      }).catch(error => {
        console.error('❌ Error mapping employee IDs to names:', error);
        // Continue with the API call without employee filter
        this.callAppointmentAPI(params);
      });
      
      // Return early to wait for employee name mapping
      return;
    }

    // Map location IDs to branch names (from modal filters)
    if (this.activeFilters.locations.length > 0) {
      const selectedLocationNames = currentLocations
        .filter((loc: any) => this.activeFilters!.locations.includes(loc.id))
        .map((loc: any) => loc.branch);
      if (selectedLocationNames.length > 0) {
        // Modal location filters override dropdown location filter
        params.branch = selectedLocationNames.join(',');
        console.log('📍 Modal location filters override dropdown filter:', selectedLocationNames);
      }
    }

    // Map package IDs to package names
    if (this.activeFilters.services.length > 0) {
      const selectedPackageNames = currentPackages
        .filter((pkg: any) => this.activeFilters!.services.includes(pkg.id))
        .map((pkg: any) => pkg.package_name);
      console.log('🎪 Selected package IDs:', this.activeFilters.services);
      console.log('🎪 Mapped package names:', selectedPackageNames);
      if (selectedPackageNames.length > 0) {
        params.package_name = selectedPackageNames.join(',');
      }
    }

    console.log('🚀 Final API parameters after mapping:', params);
    
    // If no employees to map, call API directly
    this.callAppointmentAPI(params);
  }

  private async mapEmployeeIdsToNames(employeeIds: string[]): Promise<string[]> {
    try {
      // Get all locations to fetch employees from each location
      const currentLocations = (this.profileService.locations$ as any).source?.value || [];
      
      if (currentLocations.length === 0) {
        console.warn('⚠️ No locations available for employee mapping');
        return [];
      }

      // Create API requests for each location to get employees
      const employeeRequests = currentLocations.map((location: any) => 
        this.apiService.getEmployeesByLocation(location.id)
      );

      // Execute all requests in parallel
      const responses = await firstValueFrom(forkJoin(employeeRequests));
      
      // Combine all employees from all locations
      const allEmployees: any[] = [];
      if (responses && Array.isArray(responses)) {
        responses.forEach((response: any) => {
          if (response.status && Array.isArray(response.data)) {
            allEmployees.push(...response.data);
          }
        });
      }

      // Map selected employee IDs to their names
      const selectedEmployeeNames = allEmployees
        .filter(employee => employeeIds.includes(employee.id))
        .map(employee => employee.first_name + ' ' + employee.last_name);

      console.log('👥 All employees:', allEmployees);
      console.log('👥 Selected employee names:', selectedEmployeeNames);

      return selectedEmployeeNames;
    } catch (error) {
      console.error('❌ Error fetching employees for mapping:', error);
      return [];
    }
  }

  private callAppointmentAPI(params: any): void {
    console.log('📡 Loading appointments with params:', params);

    this.appointmentService.getAppointments(params).subscribe({
      next: (response) => {
        console.log('✅ API Response received:', response);
        console.log('📊 Appointments data:', response.data?.appointments);
        console.log('📈 Total records:', response.data?.pagination?.total);
        
        if (response.data && response.data.appointments) {
          this.originalAppointments = response.data.appointments; // Store original data
          this.applyServiceFilter(); // Apply any existing service filter
          this.applyStatusFilter(); // Apply any existing status filter
          this.applyEmployeeFilter(); // Apply any existing employee filter
          this.applyLocationFilter(); // Apply any existing location filter
          this.totalRecords = response.data?.pagination?.total || 0;
          console.log('🔄 Table updated with', this.appointments.length, 'appointments');
          
          // Apply client-side sorting if there's an active sort
          if (this.currentSortField && this.currentSortOrder) {
            this.performClientSideSort();
          }
        } else {
          console.warn('⚠️ No appointments data in response');
          this.originalAppointments = [];
          this.appointments = [];
          this.totalRecords = 0;
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('❌ Error fetching appointments:', error);
        this.originalAppointments = [];
        this.appointments = [];
        this.totalRecords = 0;
        this.loading = false; // Ensure loader stops on error
      }
    });
  }

  toggleDropdown(event: Event, appointment: Appointment): void {
    event.stopPropagation();
    
    if (this.showDropdown && this.selectedAppointment === appointment) {
      this.closeDropdown();
      return;
    }
    
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    
    this.dropdownPosition = {
      top: rect.bottom + window.scrollY + 5,
      left: rect.left + window.scrollX - 110 // Adjust to align properly
    };
    
    this.selectedAppointment = appointment;
    this.showDropdown = true;
  }

  closeDropdown(): void {
    this.showDropdown = false;
    this.selectedAppointment = null;
  }

  getStatusSeverity(status: string): 'success' | 'info' | 'warning' | 'danger' {
    switch (status) {
      case 'completed':
        return 'success';
      case 'confirmed':
        return 'info';
      case 'pending':
        return 'warning';
      case 'cancelled':
        return 'danger';
      default:
        return 'info';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'confirmed':
        return 'Confirmed';
      case 'pending':
        return 'Pending';
      case 'canceled':
        return 'Canceled';
      default:
        return status;
    }
  }

  formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }) + ', ' + date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  }

  markComplete(appointment: Appointment): void {
    console.log('Mark complete clicked for:', appointment.id);
    this.appointmentToMarkComplete = appointment;
    this.isMarkCompleteModalVisible = true;
  }

  onMarkCompleteConfirm(appointment: Appointment): void {
    console.log('Mark complete confirmed for:', appointment.id);
    
    // Create payload with only the status change, keeping all other data the same
    const payload = {
      appointment_status: 'completed'
    };

    // Call the API to update the appointment
    this.appointmentService.updateAppointment(appointment.id, payload).subscribe({
      next: (response) => {
        console.log('✅ Appointment marked as completed successfully:', response);
        
        // Update the local appointment object to reflect the change
        appointment.appointment_status = 'completed';
        appointment.canMarkComplete = false;
        
        // Close the modal
        this.isMarkCompleteModalVisible = false;
        this.appointmentToMarkComplete = null;
        
        // Optionally reload the appointments to ensure data consistency
        // this.loadAppointments();
      },
      error: (error) => {
        console.error('❌ Error marking appointment as completed:', error);
        // Close the modal even on error
        this.isMarkCompleteModalVisible = false;
        this.appointmentToMarkComplete = null;
        // You could show an error toast here
      }
    });
  }

  onMarkCompleteModalClose(): void {
    this.isMarkCompleteModalVisible = false;
    this.appointmentToMarkComplete = null;
  }

  addInfoAndConfirm(appointment: Appointment): void {
    console.log('Add info and confirm:', appointment.id);
    // Open modal to add missing information
  }

  viewAppointment(appointment: Appointment): void {
    this.selectedAppointmentForModal = appointment;
    this.isModalVisible = true;
    this.closeDropdown();
  }

  rescheduleAppointment(appointment: Appointment): void {
    console.log('Reschedule appointment:', appointment.id);
    this.appointmentToReschedule = appointment;
    this.isRescheduleModalVisible = true;
    this.closeDropdown();
  }

  cancelAppointment(appointment: Appointment): void {
    console.log('Cancel appointment:', appointment.id);
    this.appointmentToCancel = appointment;
    this.isCancelModalVisible = true;
    this.closeDropdown();
  }

  onCancelConfirm(appointment: Appointment): void {
    this.isCancelModalVisible = false;
    this.isCancellationReasonModalVisible = true;
  }

  onCancelReasonSubmit(data: {item: Appointment | any, reason: string}): void {
    const payload = {
      appointment_status: 'cancelled',
      cancellation_reason: data.reason
    };

    this.appointmentService.cancelAppointment(data.item.id, payload).subscribe({
      next: (response) => {
        console.log('✅ Appointment cancelled successfully:', response);
        this.isCancellationReasonModalVisible = false;
        this.isCancellationSuccessModalVisible = true;
        // Reload appointments to reflect the change
        this.loadAppointments();
      },
      error: (error) => {
        console.error('❌ Error cancelling appointment:', error);
        this.isCancellationReasonModalVisible = false;
        this.isCancellationErrorModalVisible = true;
        this.appointmentToCancel = null;
      }
    });
  }

  onCancelModalClose(): void {
    this.isCancelModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancellationReasonModalClose(): void {
    this.isCancellationReasonModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancellationSuccessModalOkay(): void {
    this.isCancellationSuccessModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancellationSuccessModalCreateAnother(): void {
    this.isCancellationSuccessModalVisible = false;
    this.appointmentToCancel = null;

    // Emit event to parent component to open add appointment modal
    this.createAnotherAppointment.emit();
    console.log('🚀 Emitting createAnotherAppointment event to parent');
    // TODO: Navigate to create appointment page or open create appointment modal
    console.log('🚀 Navigate to create appointment');
  }

  onCancellationSuccessModalClose(): void {
    this.isCancellationSuccessModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancellationErrorModalOkay(): void {
    this.isCancellationErrorModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancellationErrorModalClose(): void {
    this.isCancellationErrorModalVisible = false;
    this.appointmentToCancel = null;
  }

  // Reschedule modal methods
  onRescheduleModalClose(): void {
    this.isRescheduleModalVisible = false;
    this.appointmentToReschedule = null;
  }

  onRescheduleUpdate(data: {appointmentId: string, payload: any}): void {
    this.appointmentService.updateAppointment(data.appointmentId, data.payload).subscribe({
      next: (response) => {
        console.log('✅ Appointment rescheduled successfully:', response);
        this.isRescheduleModalVisible = false;
        this.appointmentToReschedule = null;
        // Reload appointments to reflect the change
        this.loadAppointments();
        // You could also show a success toast here
      },
      error: (error) => {
        console.error('❌ Error rescheduling appointment:', error);
        this.isRescheduleModalVisible = false;
        this.appointmentToReschedule = null;
        // You could also show an error toast here
      }
    });
  }

  // Load appointment by ID and open details modal
  private loadAppointmentById(appointmentId: string): void {
    console.log('📋 Loading appointment details for ID:', appointmentId);
    this.appointmentService.getAppointmentById(appointmentId).subscribe({
      next: (appointment) => {
        console.log('✅ Appointment loaded successfully:', appointment);
        this.selectedAppointmentForModal = appointment.data;
        this.isModalVisible = true;
      },
      error: (error) => {
        console.error('❌ Error loading appointment:', error);
        // Optionally show an error message to the user
      }
    });
  }

  closeModal(): void {
    this.isModalVisible = false;
    this.selectedAppointmentForModal = null;
    // Remove appointmentId from URL when modal is closed
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { appointmentId: null },
      queryParamsHandling: 'merge'
    });
  }

  // Pagination methods
  onPageChange(event: any): void {
    this.currentPage = event.page;
    this.rowsPerPage = event.rows;
    this.loadAppointments();
  }

  onRowsPerPageChange(event: any): void {
    this.rowsPerPage = event.value;
    this.currentPage = 0; // Reset to first page when changing page size
    this.loadAppointments();
  }

  // Sorting methods
  onCustomSort(field: string): void {
    if (this.currentSortField === field) {
      // Toggle sort order if same field
      this.currentSortOrder = this.currentSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      // New field, start with ascending
      this.currentSortField = field;
      this.currentSortOrder = 'asc';
    }
    
    // Perform client-side sorting
    this.performClientSideSort();
  }

  // Handle sortFunction event from PrimeNG table
  onSortFunction(event: any): void {
    if (!event || typeof event !== 'object') {
      console.warn('⚠️ Invalid sort event received:', event);
      return;
    }

    const field = event.field;
    const order = event.order; // 1 for asc, -1 for desc, 0 for none
    
    console.log('🔄 Sort function called:', { field, order });
    
    if (order === 0) {
      this.currentSortField = null;
      this.currentSortOrder = null;
    } else {
      this.currentSortField = field;
      this.currentSortOrder = order === 1 ? 'asc' : 'desc';
    }
    
    // Perform client-side sorting
    this.performClientSideSort();
  }

  // Client-side sorting implementation
  private performClientSideSort(): void {
    if (!this.currentSortField || !this.currentSortOrder) {
      console.log('🔄 No active sort state, skipping client-side sort');
      return;
    }

    if (!Array.isArray(this.appointments) || this.appointments.length === 0) {
      console.log('🔄 No appointments to sort');
      return;
    }

    console.log('🔄 Performing client-side sort:', {
      field: this.currentSortField,
      order: this.currentSortOrder,
      appointmentCount: this.appointments.length
    });

    try {
      this.appointments.sort((a: any, b: any) => {
        const value1 = this.getFieldValue(a, this.currentSortField!);
        const value2 = this.getFieldValue(b, this.currentSortField!);

        let result = 0;

        if (value1 == null && value2 != null) {
          result = -1;
        } else if (value1 != null && value2 == null) {
          result = 1;
        } else if (value1 == null && value2 == null) {
          result = 0;
        } else if (this.currentSortField === 'appointment_time') {
          // Handle date sorting
          const date1 = new Date(value1);
          const date2 = new Date(value2);
          result = date1.getTime() - date2.getTime();
        } else if (typeof value1 === 'string' && typeof value2 === 'string') {
          // Handle string sorting
          result = value1.localeCompare(value2);
        } else if (typeof value1 === 'number' && typeof value2 === 'number') {
          // Handle number sorting
          result = value1 - value2;
        } else {
          // Handle other types
          result = (value1 < value2) ? -1 : (value1 > value2) ? 1 : 0;
        }

        return this.currentSortOrder === 'asc' ? result : -result;
      });

      console.log('✅ Client-side sorting completed successfully');
    } catch (error) {
      console.error('❌ Error during client-side sorting:', error);
    }
  }

  // Helper method to get field value from object
  private getFieldValue(obj: any, field: string): any {
    return field.split('.').reduce((o, f) => o && o[f], obj);
  }

  getSortState(field: string): 'asc' | 'desc' | 'none' {
    if (this.currentSortField === field) {
      return this.currentSortOrder as 'asc' | 'desc';
    }
    return 'none';
  }

  getSortIcon(field: string): string {
    const sortState = this.getSortState(field);
    
    switch (sortState) {
      case 'asc':
        if (field === 'appointment_code') {
          return 'assets/images/customer/tabler_sort-ascending-letters.svg';
        } else if (field === 'appointment_time') {
          return 'assets/images/package/sort-ascending-numbers.svg';
        } else {
          return 'assets/images/customer/tabler_sort-ascending-letters.svg';
        }
      case 'desc':
        if (field === 'appointment_code') {
          return 'assets/images/customer/sort-descending-letters.svg';
        } else if (field === 'appointment_time') {
          return 'assets/images/package/sort-descending-numbers.svg';
        } else {
          return 'assets/images/customer/sort-descending-letters.svg';
        }
      default:
        return 'assets/images/package/tabler_arrows-sort.svg';
    }
  }

  // Debug method - can be called from browser console
  testTableUpdate(): void {
    console.log('🧪 Testing manual table update...');
    this.loadAppointments();
  }

  // Service filter methods
  get hasServiceFilterValues(): boolean {
    return this.appliedServiceFilter.length > 0;
  }

  toggleServiceFilter(event: Event): void {
    event.stopPropagation();
    this.isServiceFilterOpen = !this.isServiceFilterOpen;
    
    if (this.isServiceFilterOpen) {
      this.loadServiceOptions();
      this.selectedServices = [...this.appliedServiceFilter];
      this.serviceFilterPanel.show(event);
    }
  }

  // Status filter methods
  get hasStatusFilterValues(): boolean {
    return this.appliedStatusFilter.length > 0;
  }

  toggleStatusFilter(event: Event): void {
    event.stopPropagation();
    this.isStatusFilterOpen = !this.isStatusFilterOpen;
    
    if (this.isStatusFilterOpen) {
      this.selectedStatuses = [...this.appliedStatusFilter];
      this.statusFilterPanel.show(event);
    }
  }

  // Employee filter methods
  get hasEmployeeFilterValues(): boolean {
    return this.appliedEmployeeFilter.length > 0;
  }

  toggleEmployeeFilter(event: Event): void {
    event.stopPropagation();
    this.isEmployeeFilterOpen = !this.isEmployeeFilterOpen;
    
    if (this.isEmployeeFilterOpen) {
      this.loadEmployeeOptions();
      this.selectedEmployees = [...this.appliedEmployeeFilter];
      this.employeeFilterPanel.show(event);
    }
  }

  // Location filter methods
  get hasLocationFilterValues(): boolean {
    return this.appliedLocationFilter.length > 0;
  }

  toggleLocationFilter(event: Event): void {
    event.stopPropagation();
    this.isLocationFilterOpen = !this.isLocationFilterOpen;
    
    if (this.isLocationFilterOpen) {
      this.loadLocationOptions();
      this.selectedLocations = [...this.appliedLocationFilter];
      this.locationFilterPanel.show(event);
    }
  }

  private loadServiceOptions(): void {
    // Load packages from package service instead of extracting from appointments
    this.packageService.loadPackages();
    
    // Unsubscribe from previous subscription if exists
    if (this.packageSubscription) {
      this.packageSubscription.unsubscribe();
    }
    
    this.packageSubscription = this.packageService.packages$.subscribe(packages => {
      this.serviceOptions = packages.map(pkg => ({
        label: pkg.package_name,
        value: pkg.package_name
      }));
    });
  }

  private loadEmployeeOptions(): void {
    // Get unique employee names from original appointments
    const uniqueEmployees = [...new Set(this.originalAppointments.map(app => app.employee_name))];
    this.employeeOptions = uniqueEmployees.map(employee => ({
      label: employee,
      value: employee
    }));
  }

  private loadLocationOptions(): void {
    // Load locations from profile service
    this.profileService.loadLocations();
    
    // Unsubscribe from previous subscription if exists
    if (this.locationSubscription) {
      this.locationSubscription.unsubscribe();
    }
    
    this.locationSubscription = this.profileService.locations$.subscribe(locations => {
      this.locationOptions = locations.map(location => ({
        label: location.branch,
        value: location.branch
      }));
    });
  }

  ngOnDestroy(): void {
    // Clean up subscriptions
    if (this.packageSubscription) {
      this.packageSubscription.unsubscribe();
    }
    if (this.employeeSubscription) {
      this.employeeSubscription.unsubscribe();
    }
    if (this.locationSubscription) {
      this.locationSubscription.unsubscribe();
    }
    this.routeSubscription.unsubscribe();
  }

  clearServiceFilter(): void {
    this.selectedServices = [];
    this.appliedServiceFilter = [];
    this.isServiceFilterOpen = false;
    this.serviceFilterPanel.hide(); // Hide the overlay panel
    
    // Apply remaining filters if any
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter still applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter still applied:', this.appliedEmployeeFilter);
    }
    
    if (this.appliedLocationFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedLocationFilter.includes(app.branch)
      );
      console.log('📍 Location filter still applied:', this.appliedLocationFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('🎪 Service filter cleared, showing appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  applyServiceFilter(): void {
    this.appliedServiceFilter = [...this.selectedServices];
    this.isServiceFilterOpen = false;
    this.serviceFilterPanel.hide(); // Hide the overlay panel
    
    // Apply all filters to original data
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter applied:', this.appliedEmployeeFilter);
    }
    
    if (this.appliedLocationFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedLocationFilter.includes(app.branch)
      );
      console.log('📍 Location filter applied:', this.appliedLocationFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('📊 Final filtered appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  clearStatusFilter(): void {
    this.selectedStatuses = [];
    this.appliedStatusFilter = [];
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide(); // Hide the overlay panel
    
    // Apply remaining filters if any
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter still applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter still applied:', this.appliedEmployeeFilter);
    }
    
    if (this.appliedLocationFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedLocationFilter.includes(app.branch)
      );
      console.log('📍 Location filter still applied:', this.appliedLocationFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('📊 Status filter cleared, showing appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  applyStatusFilter(): void {
    this.appliedStatusFilter = [...this.selectedStatuses];
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide(); // Hide the overlay panel
    
    // Apply all filters to original data
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter applied:', this.appliedEmployeeFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('📊 Final filtered appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  clearEmployeeFilter(): void {
    this.selectedEmployees = [];
    this.appliedEmployeeFilter = [];
    this.isEmployeeFilterOpen = false;
    this.employeeFilterPanel.hide(); // Hide the overlay panel
    
    // Apply remaining filters if any
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter still applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter still applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedLocationFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedLocationFilter.includes(app.branch)
      );
      console.log('📍 Location filter still applied:', this.appliedLocationFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('👥 Employee filter cleared, showing appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  applyEmployeeFilter(): void {
    this.appliedEmployeeFilter = [...this.selectedEmployees];
    this.isEmployeeFilterOpen = false;
    this.employeeFilterPanel.hide(); // Hide the overlay panel
    
    // Apply all filters to original data
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter applied:', this.appliedEmployeeFilter);
    }
    
    if (this.appliedLocationFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedLocationFilter.includes(app.branch)
      );
      console.log('📍 Location filter applied:', this.appliedLocationFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('📊 Final filtered appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  clearLocationFilter(): void {
    this.selectedLocations = [];
    this.appliedLocationFilter = [];
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide(); // Hide the overlay panel
    
    // Apply remaining filters if any
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter still applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter still applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter still applied:', this.appliedEmployeeFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('📍 Location filter cleared, showing appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  applyLocationFilter(): void {
    this.appliedLocationFilter = [...this.selectedLocations];
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide(); // Hide the overlay panel
    
    // Apply all filters to original data
    let filteredAppointments = [...this.originalAppointments];
    
    if (this.appliedServiceFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedServiceFilter.includes(app.package_name)
      );
      console.log('🎪 Service filter applied:', this.appliedServiceFilter);
    }
    
    if (this.appliedStatusFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedStatusFilter.includes(app.appointment_status)
      );
      console.log('📊 Status filter applied:', this.appliedStatusFilter);
    }
    
    if (this.appliedEmployeeFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedEmployeeFilter.includes(app.employee_name)
      );
      console.log('👥 Employee filter applied:', this.appliedEmployeeFilter);
    }
    
    if (this.appliedLocationFilter.length > 0) {
      filteredAppointments = filteredAppointments.filter(app => 
        this.appliedLocationFilter.includes(app.branch)
      );
      console.log('📍 Location filter applied:', this.appliedLocationFilter);
    }
    
    this.appointments = filteredAppointments;
    console.log('📊 Final filtered appointments:', this.appointments.length);
    
    // Apply client-side sorting if there's an active sort
    if (this.currentSortField && this.currentSortOrder) {
      this.performClientSideSort();
    }
  }

  // Method to handle "Add New Appointment" button click
  onAddNewAppointment(): void {
    console.log('Add new appointment clicked');
    console.log('Current emptyStateConfig:', this.emptyStateConfig);
    console.log('Has active search or filters:', this.hasActiveSearchOrFilters);
    console.log('Appointments count:', this.appointments.length);
    this.addNewAppointment.emit();
  }
}
