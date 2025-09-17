import { Component, OnInit, AfterViewInit, ViewChild, OnDestroy, ElementRef, HostListener, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CalendarOptions, EventInput, Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { FullCalendarComponent, FullCalendarModule } from '@fullcalendar/angular';
import { CalendarModule } from 'primeng/calendar';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { AppointmentService } from '../../services/appointment.service';
import { Appointment } from '../../models/appointment.model';
import { RescheduleAppointmentModalComponent } from '../reschedule-appointment-modal/reschedule-appointment-modal.component';
import { CancelAppointmentModalComponent } from '../cancel-appointment-modal/cancel-appointment-modal.component';
import { CancellationReasonModalComponent } from '../cancellation-reason-modal/cancellation-reason-modal.component';
import { CancellationSuccessModalComponent } from '../cancellation-success-modal/cancellation-success-modal.component';
import { FilterOptions } from '../appointments-filter-modal/appointments-filter-modal.component';
import { ProfileService } from '../../services/profile.service';
import { PackageService } from '../../services/package.service';
import { ApiService } from '../../services/api.service';
import { forkJoin, firstValueFrom, Subscription } from 'rxjs';

interface AppointmentEvent {
  id: string;
  title: string;
  date: string;
  status: 'confirmed' | 'rescheduled' | 'cancelled' | 'pending' | 'completed';
  time?: string;
  aptNumber: string;
  customerName?: string;
  packageName?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  employeeName?: string;
  appointmentTime?: string;
}

@Component({
  selector: 'app-appointments-calendar',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FullCalendarModule,
    CalendarModule,
    OverlayPanelModule,
    RescheduleAppointmentModalComponent,
    CancelAppointmentModalComponent,
    CancellationReasonModalComponent,
    CancellationSuccessModalComponent
  ],
  templateUrl: './appointments-calendar.component.html',
  styleUrls: ['./appointments-calendar.component.scss']
})
export class AppointmentsCalendarComponent implements OnInit, AfterViewInit, OnDestroy, OnChanges {
  @ViewChild('calendar') calendarComponent!: FullCalendarComponent;
  @ViewChild('headerElement') headerElement!: ElementRef;
  @ViewChild('datePickerDropdown') datePickerDropdown!: ElementRef;
  @ViewChild('calendarBody') calendarBody!: ElementRef;
  
  @Input() searchTerm: string = '';
  @Input() selectedLocation: string = '';
  @Input() selectedLocationLabels: string[] = [];
  @Input() activeFilters: FilterOptions | null = null;

  currentDate = new Date(); // February 2025 to show sample appointments
  currentView: 'day' | 'week' | 'month' = 'month';
  weekType: 'full' | 'work' = 'full'; // New property to track week type
  isLoading = true;

  appointments: AppointmentEvent[] = [];
  private originalAppointments: Appointment[] = []; // Store original appointment data
  private tooltipHideTimeout: any;
  private dragTooltipHideTimeout: any;
  private isDragging = false;
  private draggedEvent: any = null;
  private lastMouseX: number = 0;
  private lastMouseY: number = 0;

  // Modal properties
  isRescheduleModalVisible = false;
  isCancelModalVisible = false;
  isCancellationReasonModalVisible = false;
  isCancellationSuccessModalVisible = false;
  appointmentToReschedule: Appointment | null = null;
  appointmentToCancel: Appointment | null = null;
  droppedDate: Date | null = null;

  // Date picker properties
  showDatePicker: boolean = false;
  selectedDate: Date | Date[] | null = null;
  datePickerView: 'date' | 'month' | 'year' = 'date';
  minDate: Date = new Date();
  maxDate: Date = new Date();
  selectionMode: 'single' | 'range' | 'multiple' = 'single';

  // More events functionality
  expandedDays: Set<string> = new Set();
  maxVisibleEvents = 3;

  // Infinite scroll functionality
  private isScrollingToNext = false;
  private scrollThreshold = 50; // pixels from bottom to trigger next month
  private scrollCooldown = 1000; // milliseconds to prevent rapid navigation

  // Subscription management
  private locationsSubscription: Subscription = new Subscription();

  constructor(
    private appointmentService: AppointmentService,
    private profileService: ProfileService,
    private packageService: PackageService,
    private apiService: ApiService
  ) {}

  // Method to toggle expanded state for a day
  toggleDayExpansion(dateStr: string): void {
    console.log(`Toggling expansion for date: ${dateStr}`);
    console.log(`Current expanded days before toggle:`, Array.from(this.expandedDays));
    
    if (this.expandedDays.has(dateStr)) {
      this.expandedDays.delete(dateStr);
      console.log(`Day ${dateStr} collapsed`);
    } else {
      this.expandedDays.add(dateStr);
      console.log(`Day ${dateStr} expanded`);
    }
    
    console.log(`Current expanded days after toggle:`, Array.from(this.expandedDays));
    
    // Refresh calendar events to update the display
    this.refreshCalendarEvents();
  }

  // Method to check if a day is expanded
  isDayExpanded(dateStr: string): boolean {
    const isExpanded = this.expandedDays.has(dateStr);
    return isExpanded;
  }

  // Method to get events for a specific date
  getEventsForDate(dateStr: string): AppointmentEvent[] {
    const events = this.appointments.filter(apt => apt.date === dateStr);
    console.log(`Events for ${dateStr}:`, events);
    return events;
  }

  // Method to process events for display (with overflow handling)
  processEventsForDisplay(): EventInput[] {
    const eventsByDate = new Map<string, AppointmentEvent[]>();
    
    // Group events by date
    this.appointments.forEach(apt => {
      if (!eventsByDate.has(apt.date)) {
        eventsByDate.set(apt.date, []);
      }
      eventsByDate.get(apt.date)!.push(apt);
    });

    const processedEvents: EventInput[] = [];

    eventsByDate.forEach((events, dateStr) => {
      const isExpanded = this.isDayExpanded(dateStr);
      const totalEvents = events.length;
      
      console.log(`Processing day ${dateStr}: ${totalEvents} events, expanded: ${isExpanded}`);
      
      // Always show all events if day is expanded
      if (isExpanded) {
        console.log(`Processing ${totalEvents} events for expanded day ${dateStr}`);
        events.forEach(apt => {
          const eventInput = this.createEventInput(apt);
          processedEvents.push(eventInput);
          console.log(`Added event for expanded day: ${apt.aptNumber}`);
        });
      } else if (totalEvents <= this.maxVisibleEvents) {
        // Show all events if 3 or fewer
        events.forEach(apt => {
          processedEvents.push(this.createEventInput(apt));
        });
      } else {
        // Show first 3 events + overflow indicator
        const visibleEvents = events.slice(0, this.maxVisibleEvents);
        const overflowCount = totalEvents - this.maxVisibleEvents;
        
        // Add visible events
        visibleEvents.forEach(apt => {
          processedEvents.push(this.createEventInput(apt));
        });
        
        // Add overflow indicator
        processedEvents.push(this.createOverflowEvent(dateStr, overflowCount));
      }
    });

    // Apply search-based opacity classes
    const eventsWithSearchClasses = processedEvents.map(event => {
      if (!this.searchTerm || this.searchTerm.trim() === '') {
        // No search term, all events have full opacity
        return {
          ...event,
          classNames: [...(event.classNames || []), 'search-match']
        };
      }
      
      // Apply opacity based on search results
      const isMatch = this.matchesSearchTermForEvent(event, this.searchTerm);
      const classNames = [...(event.classNames || [])];
      
      if (isMatch) {
        classNames.push('search-match');
      } else {
        classNames.push('search-no-match');
      }
      
      return {
        ...event,
        classNames
      };
    });

    console.log(`Total processed events: ${processedEvents.length}`);
    return eventsWithSearchClasses;
  }

  // Method to create a regular event input
  private createEventInput(apt: AppointmentEvent): EventInput {
    console.log(`Creating event input for ${apt.aptNumber} on ${apt.date}`);
    const eventData: EventInput = {
      id: apt.id,
      title: ` ${apt.aptNumber}`,
      className: `event-${apt.status}`,
      extendedProps: {
        status: apt.status,
        time: apt.time,
        aptNumber: apt.aptNumber,
        customerName: apt.customerName,
        packageName: apt.packageName,
        employeeName: apt.employeeName,
        appointmentTime: apt.appointmentTime,
        vehicleMake: apt.vehicleMake,
        vehicleModel: apt.vehicleModel,
        vehicleYear: apt.vehicleYear,
        isOverflow: false
      }
    };

    // For time-based views, parse the time and create start/end times
    if (apt.time && apt.time !== '+5 more') {
      const timeRange = apt.time.split(' - ');
      if (timeRange.length === 2) {
        const startTime = this.parseTimeToDate(apt.date, timeRange[0]);
        const endTime = this.parseTimeToDate(apt.date, timeRange[1]);
        eventData.start = startTime;
        eventData.end = endTime;
      } else {
        // Fallback to date only for events without proper time format
        eventData.date = apt.date;
      }
    } else {
      // For events without time (like "+5 more"), use date only
      eventData.date = apt.date;
    }

    console.log(`Created event data:`, eventData);
    return eventData;
  }

  // Method to create an overflow event indicator
  private createOverflowEvent(dateStr: string, overflowCount: number): EventInput {
    return {
      id: `overflow-${dateStr}`,
      title: `+${overflowCount} more`,
      date: dateStr,
      className: 'event-pending overflow-indicator',
      extendedProps: {
        status: 'pending',
        isOverflow: true,
        overflowCount: overflowCount,
        dateStr: dateStr
      }
    };
  }

  calendarOptions: CalendarOptions = {
    initialView: 'dayGridMonth',
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    firstDay: 0, // Start week on Monday
    views: {
      timeGridWorkWeek: {
        type: 'timeGrid',
        duration: { days: 5 },
        buttonText: 'Work Week',
        firstDay: 1,
        dayHeaderFormat: { day: 'numeric', weekday: 'short' }
      }
    },
    headerToolbar: false, // We'll create custom header
    dayHeaderContent: (args: any) => {
      // Get the current view from the calendar API
      const calendarApi = this.calendarComponent?.getApi();
      const currentView = calendarApi?.view.type;
      
      // Show date numbers in week views
      if (currentView === 'timeGridWeek' || currentView === 'timeGridWorkWeek') {
        const date = args.date;
        const dayNumber = date.getDate();
        const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
        const dayAbbr = dayNames[date.getDay()];
        return `${dayNumber} - ${dayAbbr}`;
      } else {
        // For month and day views, show only the day abbreviation
        return args.text.substring(0, 3).toUpperCase();
      }
    },
    events: [], // Will be set in ngOnInit
    eventClick: this.handleEventClick.bind(this),
    dateClick: this.handleDateClick.bind(this),
    eventMouseEnter: this.handleEventMouseEnter.bind(this),
    eventMouseLeave: this.handleEventMouseLeave.bind(this),
    dayCellContent: (args: any) => {
      return { html: args.dayNumberText };
    },
    dayCellDidMount: (args: any) => {
      this.handleDayCellMount(args);
    },
    height: 'auto',
    aspectRatio: 1.35,
    dayMaxEvents: false, // We'll handle overflow manually
    eventDisplay: 'block',
    displayEventTime: false,
    eventOrder: (a: any, b: any) => {
      const statusOrder: { [key: string]: number } = { confirmed: 1, rescheduled: 2, cancelled: 3, pending: 4 };
      return statusOrder[a.extendedProps?.status] - statusOrder[b.extendedProps?.status];
    },
    // Time grid configuration
    slotMinTime: '01:00:00',
    slotMaxTime: '24:59:00',
    slotDuration: '01:00:00',
    slotLabelInterval: '01:00:00',
    slotLabelFormat: {
      hour: 'numeric',
      meridiem: 'short'
    },
    nowIndicator: true,
    scrollTime: '08:00:00',
    allDaySlot: false,
    // Custom event rendering
    eventContent: (arg: any) => {
      return this.renderEventContent(arg);
    },
    // Drag and drop configuration
    editable: true,
    eventDrop: this.handleEventDrop.bind(this),
    eventDragStart: this.handleEventDragStart.bind(this),
    eventDragStop: this.handleEventDragStop.bind(this)
  };

  ngOnInit(): void {
    // Load locations and packages for filter mapping
    this.profileService.loadLocations();
    this.packageService.loadPackages();
    
    // Set up location subscription to ensure default location is used
    this.setupLocationSubscription();
    
    this.loadAppointments();
    this.updateCalendarDate();
    this.initializeDatePicker();
  }

  ngAfterViewInit(): void {
    // The calendar API will be available here, but events are loaded asynchronously.
  }

  private setupLocationSubscription(): void {
    // Subscribe to locations and set default location if none is selected
    this.locationsSubscription = this.profileService.locations$.subscribe(
      (locations) => {
        if (locations.length > 0 && (!this.selectedLocationLabels || this.selectedLocationLabels.length === 0)) {
          // Set the first location as default if no location is currently selected
          this.selectedLocationLabels = [locations[0].branch];
          console.log('📍 Calendar - Default location set to:', {
            branch: locations[0].branch
          });
          // Reload appointments with the default location
          this.loadAppointments();
        }
      }
    );
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['searchTerm'] && !changes['searchTerm'].firstChange) {
      this.applySearchFilter();
    }
    
    if (changes['selectedLocation'] && !changes['selectedLocation'].firstChange) {
      console.log('Location changed in calendar component:', this.selectedLocation);
      this.loadAppointments();
    }
    
    if (changes['selectedLocationLabels'] && !changes['selectedLocationLabels'].firstChange) {
      console.log('Location labels changed in calendar component:', this.selectedLocationLabels);
      this.loadAppointments();
    }

    if (changes['activeFilters'] && !changes['activeFilters'].firstChange) {
      console.log('🎛️ Calendar - Filters changed:', this.activeFilters);
      this.loadAppointments();
    }
  }

  loadAppointments(): void {
    this.isLoading = true;
    
    // Build API parameters
    const params: any = {};

    // Add default date range (6 months before to 3 months after today)
    const defaultDateRange = this.getDefaultDateRange();
    params.start_date = defaultDateRange.startDate;
    params.end_date = defaultDateRange.endDate;
    console.log('📅 Calendar - Using default date range:', defaultDateRange);

    // Add search term if provided
    if (this.searchTerm && this.searchTerm.trim()) {
      params.search = this.searchTerm.trim();
    }

    // Add location filter if selected
    if (this.selectedLocationLabels && this.selectedLocationLabels.length > 0) {
      params.branch = this.selectedLocationLabels.join(',');
    } else {
      // If no location is selected, try to get default location from service
      const currentLocations = (this.profileService.locations$ as any).source?.value || [];
      if (currentLocations.length > 0) {
        params.branch = currentLocations[0].branch;
        console.log('📍 Calendar - Using default location for API call:', currentLocations[0].branch);
      }
    }

    // Add filters if active
    if (this.activeFilters) {
      // Map filter arrays to API parameters
      this.mapFiltersToApiParams(params);
    } else {
      // No modal filters, call API directly
      this.callAppointmentAPI(params);
    }

    // Using dummy data for now
    this.loadDummyAppointments();
  }

  private getDefaultDateRange(): { startDate: string; endDate: string } {
    // Get the current month from the calendar
    const currentMonth = this.currentDate.getMonth();
    const currentYear = this.currentDate.getFullYear();
    
    // Calculate start date: first day of previous month
    const startDate = new Date(currentYear, currentMonth - 1, 1);
    
    // Calculate end date: last day of next month
    const endDate = new Date(currentYear, currentMonth + 2, 0); // Day 0 gives us the last day of the previous month
    
    // Format dates as YYYY-MM-DD
    const formatDate = (date: Date): string => {
      return date.toISOString().split('T')[0];
    };
    
    return {
      startDate: formatDate(startDate),
      endDate: formatDate(endDate)
    };
  }

  private mapFiltersToApiParams(params: any): void {
    if (!this.activeFilters) return;

    console.log('🎯 Calendar - Mapping filters to API params:', this.activeFilters);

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
        params.employee_name = employeeNames.join(',');
        console.log('👥 Mapped employee names:', employeeNames);
        
        // Re-call the API with the updated params including employee names
        this.callAppointmentAPI(params);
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
    // Ensure default date parameters are always included
    if (!params.start_date || !params.end_date) {
      const defaultDateRange = this.getDefaultDateRange();
      params.start_date = params.start_date || defaultDateRange.startDate;
      params.end_date = params.end_date || defaultDateRange.endDate;
      console.log('📅 Calendar - Added default date range to API params:', defaultDateRange);
    }
    
    console.log('📡 Calendar - Loading appointments with params:', params);
    

    this.appointmentService.getAppointments(params).subscribe({
      next: (response) => {
        console.log('✅ Calendar - API Response received:', response);
        console.log('📊 Calendar - Appointments data:', response.data?.appointments);
        
        if (response.data && response.data.appointments) {
          this.originalAppointments = response.data.appointments; // Store original data
          this.appointments = this.transformAppointments(response.data.appointments);
          
          if (this.calendarComponent && this.calendarComponent.getApi()) {
            this.refreshCalendarEvents();
          } else {
            // Calendar not initialized yet, set events for initial load
            this.calendarOptions.events = this.getFormattedEvents();
          }
        }

        this.isLoading = false;
      },
      error: (error) => {
        console.error('❌ Calendar - Error fetching appointments:', error);
        this.isLoading = false;
      }
    });
  }

  private loadDummyAppointments(): void {
    // Dummy appointment data matching the Appointment model structure
    const allDummyAppointments: Appointment[] = [
      {
        id: "1",
        appointment_time: "2025-08-19T10:00:00.000Z",
        appointment_code: "APT001",
        appointment_status: "confirmed",
        branch: "Downtown Branch",
        created_at: "2025-08-15T08:00:00.000Z",
        customer_id: "cust_001",
        customer_name: "John Smith",
        duration: { minutes: 60 },
        employee_id: "emp_001",
        employee_name: "Mike Johnson",
        location_id: "loc_001",
        package_id: "pkg_001",
        package_name: "Premium Wash",
        source: "online",
        updated_at: "2025-08-15T08:00:00.000Z",
        vehicle_make: "Toyota",
        vehicle_model: "Camry DLX",
        vehicle_year: 1985,
        price: "59.00"
      },
      {
        id: "2",
        appointment_time: "2025-08-20T14:30:00.000Z",
        appointment_code: "APT002",
        appointment_status: "pending",
        branch: "Downtown Branch",
        created_at: "2025-08-15T09:00:00.000Z",
        customer_id: "cust_002",
        customer_name: "Sarah Davis",
        duration: { minutes: 45 },
        employee_id: "emp_002",
        employee_name: "Alex Brown",
        location_id: "loc_001",
        package_id: "pkg_002",
        package_name: "Basic Wash",
        source: "phone",
        updated_at: "2025-08-15T09:00:00.000Z",
        vehicle_make: "Honda",
        vehicle_model: "Civic",
        vehicle_year: 2022,
        price: "39.00"
      },
      {
        id: "3",
        appointment_time: "2025-08-21T09:00:00.000Z",
        appointment_code: "APT003",
        appointment_status: "confirmed",
        branch: "North Branch",
        created_at: "2025-08-16T10:00:00.000Z",
        customer_id: "cust_003",
        customer_name: "Robert Wilson",
        duration: { minutes: 90 },
        employee_id: "emp_003",
        employee_name: "Lisa Garcia",
        location_id: "loc_002",
        package_id: "pkg_003",
        package_name: "Deluxe Detailing",
        source: "online",
        updated_at: "2025-08-16T10:00:00.000Z",
        vehicle_make: "BMW",
        vehicle_model: "X5",
        vehicle_year: 2023,
        price: "49.00"
      },
      {
        id: "4",
        appointment_time: "2025-08-21T15:00:00.000Z",
        appointment_code: "APT004",
        appointment_status: "cancelled",
        branch: "South Branch",
        created_at: "2025-08-17T11:00:00.000Z",
        customer_id: "cust_004",
        customer_name: "Emily Taylor",
        duration: { minutes: 30 },
        employee_id: "emp_004",
        employee_name: "David Martinez",
        location_id: "loc_003",
        package_id: "pkg_004",
        package_name: "Quick Rinse",
        source: "walk-in",
        updated_at: "2025-08-17T11:00:00.000Z",
        vehicle_make: "Mercedes",
        vehicle_model: "C-Class",
        vehicle_year: 2021,
        price: "29.00"
      }
    ];

    // Filter appointments based on selected location
    let dummyAppointments: Appointment[];
    if (this.selectedLocationLabels && this.selectedLocationLabels.length > 0) {
      dummyAppointments = allDummyAppointments.filter(apt => 
        this.selectedLocationLabels.includes(apt.branch)
      );
      console.log(`Filtered appointments for locations ${this.selectedLocationLabels}:`, dummyAppointments.length);
    } else {
      // If no location is selected, use default location (first location)
      const currentLocations = (this.profileService.locations$ as any).source?.value || [];
      if (currentLocations.length > 0) {
        const defaultLocation = currentLocations[0].branch;
        dummyAppointments = allDummyAppointments.filter(apt => 
          apt.branch === defaultLocation
        );
        console.log(`Filtered appointments for default location ${defaultLocation}:`, dummyAppointments.length);
      } else {
        dummyAppointments = allDummyAppointments;
      }
    }

    this.originalAppointments = dummyAppointments;
    this.appointments = this.transformAppointments(dummyAppointments);
    
    if (this.calendarComponent && this.calendarComponent.getApi()) {
      this.refreshCalendarEvents();
    } else {
      // Calendar not initialized yet, set events for initial load
      this.calendarOptions.events = this.getFormattedEvents();
    }

    this.isLoading = false;
  }

  private transformAppointments(appointments: Appointment[]): AppointmentEvent[] {
    if (!appointments) {
      return [];
    }
    return appointments.map(apt => {
      const startTime = new Date(apt.appointment_time);
      const endTime = new Date(startTime.getTime() + (apt.duration?.minutes || 60) * 60000);

      const formatTime = (date: Date) => {
        return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      };

      let calendarStatus: 'completed' | 'confirmed' | 'rescheduled' | 'cancelled' | 'pending' = 'pending';
      switch (apt.appointment_status) {
        case 'confirmed':
          calendarStatus = 'confirmed';
          break;
        case 'completed':
          calendarStatus = 'completed';
          break;
        case 'cancelled':
          calendarStatus = 'cancelled';
          break;
        case 'pending':
          calendarStatus = 'pending';
          break;
      }

      return {
        id: `${apt.appointment_code}`,
        title: ` ${apt.appointment_code}`,
        date: startTime.toISOString().split('T')[0],
        status: calendarStatus,
        time: `${formatTime(startTime)} - ${formatTime(endTime)}`,
        aptNumber: apt.appointment_code, // Just the code without "APT" prefix
        customerName: apt.customer_name,
        packageName: apt.package_name,
        employeeName: apt.employee_name,
        appointmentTime: apt.appointment_time,
        // Vehicle data from API
        vehicleMake: apt.vehicle_make,
        vehicleModel: apt.vehicle_model,
        vehicleYear: apt.vehicle_year?.toString()

        // id: `${apt.appointment_code}`,
        // appointment_time: apt.appointment_time,
        // appointment_code: apt.appointment_code,
        // appointment_status: apt.appointment_status,
        // branch: apt.branch,
        // created_at: apt.created_at,
        // customer_id: apt.customer_id,
        // customer_name: apt.customer_name,
        // duration: apt.duration,
        // employee_id: apt.employee_id,
        // employee_name: apt.employee_name,
        // location_id: apt.location_id,
        // package_id: apt.package_id,
        // package_name: apt.package_name,
        // source: apt.source,
        // updated_at: apt.updated_at,
        // vehicle_make: apt.vehicle_make,
        // vehicle_model: apt.vehicle_model,
        // vehicle_year: apt.vehicle_year
      };
    });
  }

  private refreshCalendarEvents(): void {
    const calendarApi = this.calendarComponent.getApi();
    calendarApi.removeAllEvents();
    calendarApi.addEventSource(this.processEventsForDisplay());
    
    // Update day cell classes after a brief delay to ensure DOM is updated
    setTimeout(() => {
      this.updateDayCellClasses();
    }, 100);
  }

  // Method to update day cell classes for expanded days
  private updateDayCellClasses(): void {
    const dayCells = document.querySelectorAll('.fc-daygrid-day');
    dayCells.forEach((dayCell: Element) => {
      // Get the actual date from the cell's data attribute
      const dateAttr = dayCell.getAttribute('data-date');
      if (dateAttr) {
        const dateStr = dateAttr;
        const eventsContainer = dayCell.querySelector('.fc-daygrid-day-events');
        
        if (eventsContainer) {
          if (this.isDayExpanded(dateStr)) {
            eventsContainer.classList.add('expanded');
            console.log(`Added expanded class to day ${dateStr}`);
          } else {
            eventsContainer.classList.remove('expanded');
          }
        }
      }
    });
  }

  getFormattedEvents(): EventInput[] {
    return this.processEventsForDisplay();
  }

  private parseTimeToDate(dateStr: string, timeStr: string): Date {
    const date = new Date(dateStr);
    const time = timeStr.trim();
    
    // Parse time format like "10:00 AM" or "2:30 PM"
    const timeMatch = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1]);
      const minutes = parseInt(timeMatch[2]);
      const meridiem = timeMatch[3].toUpperCase();
      
      if (meridiem === 'PM' && hours !== 12) {
        hours += 12;
      } else if (meridiem === 'AM' && hours === 12) {
        hours = 0;
      }
      
      date.setHours(hours, minutes, 0, 0);
    }
    
    return date;
  }

  private isDurationGreaterThanOneHour(timeRange: string): boolean {
    const timeParts = timeRange.split(' - ');
    if (timeParts.length !== 2) {
      return false;
    }

    const startTime = timeParts[0].trim();
    const endTime = timeParts[1].trim();

    // Parse start and end times
    const startDate = this.parseTimeToDate('2024-01-01', startTime);
    const endDate = this.parseTimeToDate('2024-01-01', endTime);

    // Calculate duration in milliseconds
    const durationMs = endDate.getTime() - startDate.getTime();
    
    // Convert to hours (1 hour = 60 * 60 * 1000 milliseconds)
    const durationHours = durationMs / (60 * 60 * 1000);
    
    // Return true if duration is greater than 1 hour
    return durationHours > 1;
  }

  updateCalendarDate(): void {
    if (this.calendarComponent) {
      const calendarApi = this.calendarComponent.getApi();
      calendarApi.gotoDate(this.currentDate);
      
      // Reload appointments with new date range for month view
      if (this.currentView === 'month') {
        console.log('📅 Calendar - Calendar date updated, reloading appointments with updated date range');
        this.loadAppointments();
      }
    }
  }

  get currentHeaderText(): string {
    switch (this.currentView) {
      case 'day':
        return this.currentDate.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      case 'week':
        const startOfWeek = this.weekType === 'work' ? this.getStartOfWorkWeek(this.currentDate) : this.getStartOfWeek(this.currentDate);
        const endOfWeek = new Date(startOfWeek);
        
        // Adjust end date based on week type
        if (this.weekType === 'work') {
          endOfWeek.setDate(startOfWeek.getDate() + 4); // Monday to Friday (5 days)
        } else {
          endOfWeek.setDate(startOfWeek.getDate() + 6); // Full week (7 days)
        }
        
        const startMonth = startOfWeek.toLocaleDateString('en-US', { month: 'short' });
        const startDay = startOfWeek.getDate();
        const endMonth = endOfWeek.toLocaleDateString('en-US', { month: 'short' });
        const endDay = endOfWeek.getDate();
        const year = startOfWeek.getFullYear();
        
        if (startOfWeek.getMonth() === endOfWeek.getMonth()) {
          return `${startMonth} ${startDay} - ${endDay}, ${year}`;
        } else {
          return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
        }
      case 'month':
      default:
        return this.currentDate.toLocaleDateString('en-US', { 
          month: 'long', 
          year: 'numeric' 
        });
    }
  }

  private getStartOfWeek(date: Date): Date {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day; // Sunday is 0
    startOfWeek.setDate(diff);
    return startOfWeek;
  }

  private getStartOfWorkWeek(date: Date): Date {
    const startOfWeek = new Date(date);
    const day = startOfWeek.getDay();
    // For work week, we want Monday (1) to be the start
    // Sunday is 0, Monday is 1, Tuesday is 2, etc.
    // To get to Monday, we need to go back (day - 1) days
    // But if it's Sunday (day = 0), we need to go back 6 days
    const diff = day === 0 ? -6 : -(day - 1);
    startOfWeek.setDate(startOfWeek.getDate() + diff);
    return startOfWeek;
  }

  navigateMonth(direction: 'prev' | 'next'): void {
    if (this.calendarComponent) {
      const calendarApi = this.calendarComponent.getApi();
      if (direction === 'prev') {
        calendarApi.prev();
        // Update currentDate based on view
        switch (this.currentView) {
          case 'day':
            this.currentDate.setDate(this.currentDate.getDate() - 1);
            break;
          case 'week':
            this.currentDate.setDate(this.currentDate.getDate() - 7);
            break;
          case 'month':
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            break;
        }
      } else {
        calendarApi.next();
        // Update currentDate based on view
        switch (this.currentView) {
          case 'day':
            this.currentDate.setDate(this.currentDate.getDate() + 1);
            break;
          case 'week':
            this.currentDate.setDate(this.currentDate.getDate() + 7);
            break;
          case 'month':
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            break;
        }
      }
      
      // Clear expanded days when navigating to a new month
      if (this.currentView === 'month') {
        this.expandedDays.clear();
      }
      
      // Reset scroll position to top when navigating to new month
     
      
      // Reload appointments with new date range for month view
      if (this.currentView === 'month') {
        console.log('📅 Calendar - Navigating to new month, reloading appointments with updated date range');
        this.loadAppointments();
      }
    }
  }

  changeView(view: 'day' | 'week' | 'month'): void {
    this.currentView = view;
    if (this.calendarComponent) {
      const calendarApi = this.calendarComponent.getApi();
      switch (view) {
        case 'day':
          calendarApi.changeView('timeGridDay');
          break;
        case 'week':
          // Use the appropriate week view based on weekType
          const weekView = this.weekType === 'work' ? 'timeGridWorkWeek' : 'timeGridWeek';
          
          // Navigate to the appropriate week start
          let targetDate: Date;
          if (this.weekType === 'work') {
            targetDate = this.getStartOfWorkWeek(this.currentDate);
          } else {
            targetDate = this.getStartOfWeek(this.currentDate);
          }
          
          calendarApi.gotoDate(targetDate);
          calendarApi.changeView(weekView);
          break;
        case 'month':
          calendarApi.changeView('dayGridMonth');
          break;
      }
      // Update the current date to match the calendar's current date
      this.currentDate = calendarApi.getDate();
      
      // Clear expanded days when switching views (since overflow only applies to month view)
      if (view !== 'month') {
        this.expandedDays.clear();
      }
      
      // Reload appointments with new date range when switching to month view
      if (view === 'month') {
        console.log('📅 Calendar - Switching to month view, reloading appointments with updated date range');
        this.loadAppointments();
      } else {
        // Refresh events to ensure proper rendering with new view
        setTimeout(() => {
          this.refreshCalendarEvents();
        }, 100);
      }
    }
  }

  changeWeekType(weekType: 'full' | 'work'): void {
    this.weekType = weekType;
    if (this.currentView === 'week' && this.calendarComponent) {
      const calendarApi = this.calendarComponent.getApi();
      const weekView = weekType === 'work' ? 'timeGridWorkWeek' : 'timeGridWeek';
      
      // Get the current date and navigate to the appropriate week start
      const currentDate = calendarApi.getDate();
      let targetDate: Date;
      
      if (weekType === 'work') {
        // For work week, navigate to the Monday of the current week
        targetDate = this.getStartOfWorkWeek(currentDate);
      } else {
        // For full week, navigate to the Sunday of the current week
        targetDate = this.getStartOfWeek(currentDate);
      }
      
      calendarApi.gotoDate(targetDate);
      calendarApi.changeView(weekView);
      
      // Refresh events to ensure proper rendering with new view
      setTimeout(() => {
        this.refreshCalendarEvents();
      }, 100);
    }
  }

  
 

  
  handleEventClick(clickInfo: any): void {
    const eventProps = clickInfo.event.extendedProps;
    
    // Check if this is an overflow event
    if (eventProps.isOverflow) {
      // Toggle expansion for this day
      this.toggleDayExpansion(eventProps.dateStr);
      return;
    }
    
    console.log('Event clicked:', eventProps);
  }

  handleDateClick(dateInfo: any): void {
    console.log('Date clicked:', dateInfo.dateStr);
  }

  handleEventMouseEnter(mouseEnterInfo: any): void {
    const event = mouseEnterInfo.event;
    const eventProps = event.extendedProps;
    
    // Don't show tooltip for overflow events
    if (eventProps.isOverflow) {
      return;
    }
    
    this.showEventTooltip(mouseEnterInfo.el, eventProps);
  }

  handleEventMouseLeave(mouseLeaveInfo: any): void {
    const event = mouseLeaveInfo.event;
    const eventProps = event.extendedProps;
    
    // Don't hide tooltip for overflow events (since we don't show them)
    if (eventProps.isOverflow) {
      return;
    }
    
    // Delay hiding to allow mouse movement to tooltip
    this.tooltipHideTimeout = setTimeout(() => {
      this.hideEventTooltip();
    }, 150);
  }

  private showEventTooltip(element: HTMLElement, eventProps: any): void {
    // Clear any pending hide timeout
    if (this.tooltipHideTimeout) {
      clearTimeout(this.tooltipHideTimeout);
      this.tooltipHideTimeout = null;
    }
    
    // Remove existing tooltip
    this.hideEventTooltip();
    
    // Create tooltip container
    const tooltipContainer = document.createElement('div');
    tooltipContainer.className = 'appointment-tooltip-container';
    // Initialize with offscreen position to prevent flash
    tooltipContainer.style.position = 'fixed';
    tooltipContainer.style.left = '-9999px';
    tooltipContainer.style.top = '-9999px';
    
    // Create tooltip arrow
    const arrow = document.createElement('div');
    arrow.className = 'tooltip-arrow';
    
         // Create tooltip content
     const tooltip = document.createElement('div');
     tooltip.className = `appointment-tooltip tooltip-status-${eventProps.status}`;
    
    // Format appointment date and time
    const appointmentDate = new Date(eventProps.appointmentTime);
    const formattedDate = appointmentDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const timeString = eventProps.time || 'Time not available';
    
    // Get status icon based on appointment status
    const statusIcon = this.getStatusIconSVG(eventProps.status);
    
    // Create tooltip HTML structure matching Figma design exactly
    const isCompleted = eventProps.status === 'completed';
    
    tooltip.innerHTML = `
      <div class="tooltip-header">
                 <div class="appointment-title-section">
           <span class="appointment-title"> ${eventProps.aptNumber || 'Unknown'}: ${eventProps.customerName || 'Customer Name'}</span>
           <div class="status-icon"></div>
         </div>
      </div>
      
      <div class="tooltip-content">
        <div class="info-row">
          <div class="info-icon">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M7 3.82048V7.15381L9 9.15381M1 7.15381C1 7.94174 1.15519 8.72196 1.45672 9.44991C1.75825 10.1779 2.20021 10.8393 2.75736 11.3964C3.31451 11.9536 3.97595 12.3956 4.7039 12.6971C5.43185 12.9986 6.21207 13.1538 7 13.1538C7.78793 13.1538 8.56815 12.9986 9.2961 12.6971C10.0241 12.3956 10.6855 11.9536 11.2426 11.3964C11.7998 10.8393 12.2417 10.1779 12.5433 9.44991C12.8448 8.72196 13 7.94174 13 7.15381C13 5.56251 12.3679 4.03639 11.2426 2.91117C10.1174 1.78595 8.5913 1.15381 7 1.15381C5.4087 1.15381 3.88258 1.78595 2.75736 2.91117C1.63214 4.03639 1 5.56251 1 7.15381Z" stroke="white" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

          </div>
          <span class="info-text">${formattedDate}  ${timeString}</span>
        </div>
        
        <div class="info-row">
          <div class="info-icon">
            <svg width="12" height="14" viewBox="0 0 12 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4.00065 2.48714H2.66732C2.3137 2.48714 1.97456 2.62762 1.72451 2.87767C1.47446 3.12771 1.33398 3.46685 1.33398 3.82048V11.8205C1.33398 12.1741 1.47446 12.5132 1.72451 12.7633C1.97456 13.0133 2.3137 13.1538 2.66732 13.1538H9.33398C9.68761 13.1538 10.0267 13.0133 10.2768 12.7633C10.5268 12.5132 10.6673 12.1741 10.6673 11.8205V3.82048C10.6673 3.46685 10.5268 3.12771 10.2768 2.87767C10.0267 2.62762 9.68761 2.48714 9.33398 2.48714H8.00065M4.00065 2.48714C4.00065 2.13352 4.14113 1.79438 4.39118 1.54433C4.64122 1.29428 4.98036 1.15381 5.33398 1.15381H6.66732C7.02094 1.15381 7.36008 1.29428 7.61013 1.54433C7.86018 1.79438 8.00065 2.13352 8.00065 2.48714M4.00065 2.48714C4.00065 2.84076 4.14113 3.1799 4.39118 3.42995C4.64122 3.68 4.98036 3.82048 5.33398 3.82048H6.66732C7.02094 3.82048 7.36008 3.68 7.61013 3.42995C7.86018 3.1799 8.00065 2.84076 8.00065 2.48714M4.00065 7.15381H8.00065M4.00065 9.82047H8.00065" stroke="white" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

          </div>
          <span class="info-text">${eventProps.packageName || 'Package Name'}</span>
        </div>
        
        <div class="info-row">
          <div class="info-icon">
            <svg width="14" height="11" viewBox="0 0 14 11" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.33333 8.48714C2.33333 8.84076 2.47381 9.1799 2.72386 9.42995C2.97391 9.68 3.31304 9.82047 3.66667 9.82047C4.02029 9.82047 4.35943 9.68 4.60948 9.42995C4.85952 9.1799 5 8.84076 5 8.48714M2.33333 8.48714C2.33333 8.13352 2.47381 7.79438 2.72386 7.54433C2.97391 7.29428 3.31304 7.15381 3.66667 7.15381C4.02029 7.15381 4.35943 7.29428 4.60948 7.54433C4.85952 7.79438 5 8.13352 5 8.48714M2.33333 8.48714H1V4.48714M5 8.48714H9M9 8.48714C9 8.84076 9.14048 9.1799 9.39052 9.42995C9.64057 9.68 9.97971 9.82047 10.3333 9.82047C10.687 9.82047 11.0261 9.68 11.2761 9.42995C11.5262 9.1799 11.6667 8.84076 11.6667 8.48714M9 8.48714C9 8.13352 9.14048 7.79438 9.39052 7.54433C9.64057 7.29428 9.97971 7.15381 10.3333 7.15381C10.687 7.15381 11.0261 7.29428 11.2761 7.54433C11.5262 7.79438 11.6667 8.13352 11.6667 8.48714M11.6667 8.48714H13V5.82047C13 5.46685 12.8595 5.12771 12.6095 4.87767C12.3594 4.62762 12.0203 4.48714 11.6667 4.48714H11M1 4.48714L2.33333 1.15381H8.33333L11 4.48714M1 4.48714H11M7 4.48714V1.15381" stroke="white" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

          </div>
          <span class="info-text">${eventProps.vehicleYear || 'N/A'} ${eventProps.vehicleMake || 'Vehicle Make'} ${eventProps.vehicleModel || 'Model'}</span>
        </div>
        
        <div class="info-row">
          <div class="info-icon">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M3.112 11.7198C3.27701 11.1706 3.61464 10.6893 4.07483 10.3471C4.53502 10.005 5.09323 9.82031 5.66667 9.82047H8.33333C8.9075 9.82028 9.46641 10.0054 9.92692 10.3483C10.3874 10.6913 10.725 11.1737 10.8893 11.7238M1 7.15381C1 7.94174 1.15519 8.72196 1.45672 9.44991C1.75825 10.1779 2.20021 10.8393 2.75736 11.3964C3.31451 11.9536 3.97595 12.3956 4.7039 12.6971C5.43185 12.9986 6.21207 13.1538 7 13.1538C7.78793 13.1538 8.56815 12.9986 9.2961 12.6971C10.0241 12.3956 10.6855 11.9536 11.2426 11.3964C11.7998 10.8393 12.2417 10.1779 12.5433 9.44991C12.8448 8.72196 13 7.94174 13 7.15381C13 6.36588 12.8448 5.58566 12.5433 4.85771C12.2417 4.12975 11.7998 3.46832 11.2426 2.91117C10.6855 2.35402 10.0241 1.91206 9.2961 1.61053C8.56815 1.309 7.78793 1.15381 7 1.15381C6.21207 1.15381 5.43185 1.309 4.7039 1.61053C3.97595 1.91206 3.31451 2.35402 2.75736 2.91117C2.20021 3.46832 1.75825 4.12975 1.45672 4.85771C1.15519 5.58566 1 6.36588 1 7.15381ZM5 5.82047C5 6.35091 5.21071 6.85962 5.58579 7.23469C5.96086 7.60976 6.46957 7.82047 7 7.82047C7.53043 7.82047 8.03914 7.60976 8.41421 7.23469C8.78929 6.85962 9 6.35091 9 5.82047C9 5.29004 8.78929 4.78133 8.41421 4.40626C8.03914 4.03119 7.53043 3.82048 7 3.82048C6.46957 3.82048 5.96086 4.03119 5.58579 4.40626C5.21071 4.78133 5 5.29004 5 5.82047Z" stroke="white" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

          </div>
          <span class="info-text">${eventProps.employeeName || 'Employee Name'}</span>
        </div>
      </div>
      
      ${!isCompleted ? `
      <div class="tooltip-actions">
        <button class="reschedule-btn" data-apt-id="${eventProps.aptNumber || 'Unknown'}">Reschedule</button>
        <div class="cancel-link" data-apt-id="${eventProps.aptNumber || 'Unknown'}">Cancel Appointment</div>
      </div>
      ` : ''}
    `;
    
    // We'll append arrow and tooltip in the correct order after positioning
    // For now, just append tooltip
    tooltipContainer.appendChild(tooltip);
    
    // Add event listeners for action buttons if not completed
    if (!isCompleted) {
      const rescheduleBtn = tooltip.querySelector('.reschedule-btn') as HTMLElement;
      const cancelLink = tooltip.querySelector('.cancel-link') as HTMLElement;
      
      if (rescheduleBtn) {
        rescheduleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onRescheduleAppointment(eventProps.aptNumber || 'Unknown');
        });
      }
      
      if (cancelLink) {
        cancelLink.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onCancelAppointment(eventProps.aptNumber || 'Unknown');
        });
      }
    }
    
    // Add mouse event listeners to keep tooltip visible when hovered
    tooltipContainer.addEventListener('mouseenter', () => {
      if (this.tooltipHideTimeout) {
        clearTimeout(this.tooltipHideTimeout);
        this.tooltipHideTimeout = null;
      }
    });
    
    tooltipContainer.addEventListener('mouseleave', () => {
      this.tooltipHideTimeout = setTimeout(() => {
        this.hideEventTooltip();
      }, 150);
    });
    
    // Add to DOM
    document.body.appendChild(tooltipContainer);
    
    // Position tooltip after a brief delay to ensure DOM is rendered
    setTimeout(() => {
      this.positionTooltip(tooltipContainer, element, arrow);
    }, 0);
  }

  private positionTooltip(tooltipContainer: HTMLElement, targetElement: HTMLElement, arrow: HTMLElement): void {
    const tooltip = tooltipContainer.querySelector('.appointment-tooltip') as HTMLElement;
    if (!tooltip) return;

    // Ensure target element still exists and is visible
    if (!targetElement.isConnected || !document.body.contains(targetElement)) {
      this.hideEventTooltip();
      return;
    }

    // Get target element position relative to viewport
    const targetRect = targetElement.getBoundingClientRect();
    
    // Reset tooltip position to measure properly
    tooltipContainer.style.left = '0px';
    tooltipContainer.style.top = '0px';
    tooltipContainer.style.visibility = 'hidden';
    
    // Force reflow to get accurate measurements
    tooltipContainer.offsetHeight;
    
    const tooltipRect = tooltip.getBoundingClientRect();
    
    // Hide during positioning
    tooltipContainer.style.visibility = 'visible';
    
    // Calculate horizontal position (center tooltip on target)
    let leftPos = targetRect.left + (targetRect.width / 2) - (tooltipRect.width / 2);
    
    // Ensure tooltip doesn't go off screen horizontally
    const margin = 10;
    if (leftPos < margin) {
      leftPos = margin;
    } else if (leftPos + tooltipRect.width > window.innerWidth - margin) {
      leftPos = window.innerWidth - tooltipRect.width - margin;
    }
    
    // Calculate vertical position (below the target element by default)
    let topPos = targetRect.bottom + 5;
    let isFlipped = false;
    
    // Check if tooltip would go below viewport, if so position it above
    if (topPos + tooltipRect.height > window.innerHeight - margin) {
      topPos = targetRect.top - tooltipRect.height - 5;
      isFlipped = true;
    }
    
    // Ensure tooltip doesn't go above viewport (fallback)
    if (topPos < margin) {
      topPos = margin;
    }
    
    // Append arrow in correct order based on position
    if (isFlipped) {
      // Tooltip above event: Tooltip first, then arrow (arrow points down)
      tooltipContainer.appendChild(arrow);
      arrow.classList.add('flipped');
    } else {
      // Tooltip below event: Arrow first, then tooltip (arrow points up)
      tooltipContainer.insertBefore(arrow, tooltip);
      arrow.classList.remove('flipped');
    }
    
    // Apply final positioning
    tooltipContainer.style.position = 'fixed';
    tooltipContainer.style.left = `${Math.round(leftPos)}px`;
    tooltipContainer.style.top = `${Math.round(topPos)}px`;
    tooltipContainer.style.zIndex = '1050';
  }

  private hideEventTooltip(): void {
    // Clear any pending timeout
    if (this.tooltipHideTimeout) {
      clearTimeout(this.tooltipHideTimeout);
      this.tooltipHideTimeout = null;
    }
    
    const tooltip = document.querySelector('.appointment-tooltip-container');
    if (tooltip) {
      tooltip.remove();
    }
  }

  private getStatusIconSVG(status: string): string {
    switch (status) {
      case 'confirmed':
      case 'completed':
        return `
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="6.416" fill="#0CF0BB" stroke="#0CF0BB" stroke-width="1.168"/>
            <path d="M4.33 7L6.17 8.83L9.83 5.17" stroke="white" stroke-width="1.168" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        `;
      case 'pending':
      case 'rescheduled':
      case 'canceled':
      default:
        return `
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M2.33 7A4.67 4.67 0 0 1 7 2.33V3.5L8.75 1.75L7 0V2.33A6.53 6.53 0 0 0 0.47 7H2.33Z" fill="#609AF8"/>
          </svg>
        `;
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'confirmed':
        return 'tabler:circle-check-filled';
      case 'rescheduled':
      case 'cancelled':
      case 'pending':
        return 'tabler:refresh';
      default:
        return '';
    }
  }

  // Date picker methods
  initializeDatePicker(): void {
    const currentYear = new Date().getFullYear();
    this.minDate = new Date(currentYear - 5, 0, 1);
    this.maxDate = new Date(currentYear + 5, 11, 31);
    this.configureDatePickerForView();
  }

  onHeaderClick(): void {
    this.configureDatePickerForView();
    this.showDatePicker = true;
  }

  configureDatePickerForView(): void {
    switch (this.currentView) {
      case 'month':
        this.datePickerView = 'month';
        this.selectionMode = 'single';
        this.selectedDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
        break;
      case 'week':
        this.datePickerView = 'date';
        this.selectionMode = 'range';
        const startOfWeek = this.getStartOfWeek(this.currentDate);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        this.selectedDate = [new Date(startOfWeek), new Date(endOfWeek)];
        break;
      case 'day':
        this.datePickerView = 'date';
        this.selectionMode = 'single';
        this.selectedDate = new Date(this.currentDate);
        break;
    }
  }

  onDateSelect(event: any): void {
    const selectedDate = event;
    
    if (!selectedDate) return;

    switch (this.currentView) {
      case 'month':
        if (selectedDate instanceof Date) {
          this.currentDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
          this.updateCalendarDate();
          // Reload appointments with new date range for the selected month
          console.log('📅 Calendar - Month selected via date picker, reloading appointments with updated date range');
          this.loadAppointments();
        }
        break;
      case 'week':
        if (Array.isArray(selectedDate) && selectedDate.length === 2) {
          // Use the first date of the selected range to navigate to that week
          this.currentDate = new Date(selectedDate[0]);
          this.updateCalendarDate();
        } else if (selectedDate instanceof Date) {
          // If a single date is selected, calculate the week range
          const startOfWeek = this.getStartOfWeek(selectedDate);
          const endOfWeek = new Date(startOfWeek);
          endOfWeek.setDate(startOfWeek.getDate() + 6);
          this.selectedDate = [new Date(startOfWeek), new Date(endOfWeek)];
          this.currentDate = new Date(selectedDate);
          this.updateCalendarDate();
        }
        break;
      case 'day':
        if (selectedDate instanceof Date) {
          this.currentDate = new Date(selectedDate);
          this.updateCalendarDate();
        }
        break;
    }
    
    this.showDatePicker = false;
  }

  onDatePickerHide(): void {
    this.showDatePicker = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    // Handle date picker clicks
    if (this.showDatePicker && this.headerElement) {
      const target = event.target as Node;
      const headerEl = this.headerElement.nativeElement;
      
      // Check if dropdown element exists before accessing it
      if (this.datePickerDropdown) {
        const dropdownEl = this.datePickerDropdown.nativeElement;
        
        // Close dropdown if clicked outside of header or dropdown
        if (!headerEl.contains(target) && !dropdownEl.contains(target)) {
          this.showDatePicker = false;
        }
      } else {
        // If dropdown element doesn't exist, just check header
        if (!headerEl.contains(target)) {
          this.showDatePicker = false;
        }
      }
    }
    
    // Handle expanded day overlay clicks
    const target = event.target as Element;
    const isExpandedOverlay = target.closest('.fc-daygrid-day-events.expanded');
    const isCalendarEvent = target.closest('.fc-event');
    const isCalendarCell = target.closest('.fc-daygrid-day');
    
    // If clicked outside of expanded overlay and not on a calendar event, close all expanded days
    if (!isExpandedOverlay && !isCalendarEvent ) {
      this.expandedDays.clear();
      this.refreshCalendarEvents();
    }
    
    // Clear drag state if clicking outside during drag
    if (this.isDragging) {
      this.isDragging = false;
      this.draggedEvent = null;
      this.hideDragTooltip();
      document.removeEventListener('mousemove', this.handleDragMouseMove.bind(this));
    }
  }

  @HostListener('document:keydown', ['$event'])
  onDocumentKeydown(event: KeyboardEvent): void {
    // Clear drag state if pressing escape during drag
    if (event.key === 'Escape' && this.isDragging) {
      this.isDragging = false;
      this.draggedEvent = null;
      this.hideDragTooltip();
      document.removeEventListener('mousemove', this.handleDragMouseMove.bind(this));
    }
  }

  // Custom week selection for week view
  getWeekRanges(month: Date): { start: Date; end: Date; }[] {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    
    const weeks: { start: Date; end: Date; }[] = [];
    const currentWeekStart = this.getStartOfWeek(firstDay);
    
    while (currentWeekStart <= lastDay) {
      const weekEnd = new Date(currentWeekStart);
      weekEnd.setDate(currentWeekStart.getDate() + 6);
      
      weeks.push({
        start: new Date(currentWeekStart),
        end: new Date(weekEnd)
      });
      
      currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    }
    
    return weeks;
  }

  onRescheduleAppointment(aptNumber: string): void {
    console.log('Reschedule appointment:', aptNumber);
    // Find the appointment in the appointments array
    const appointment = this.findAppointmentByAptNumber(aptNumber);
    if (appointment) {
      this.appointmentToReschedule = appointment;
      this.isRescheduleModalVisible = true;
    }
    this.hideEventTooltip();
  }

  onCancelAppointment(aptNumber: string): void {
    console.log('Cancel appointment:', aptNumber);
    // Find the appointment in the appointments array
    const appointment = this.findAppointmentByAptNumber(aptNumber);
    if (appointment) {
      this.appointmentToCancel = appointment;
      this.isCancelModalVisible = true;
    }
    this.hideEventTooltip();
  }

  private findAppointmentByAptNumber(aptNumber: string): Appointment | null {
    // Find the appointment from this.originalAppointments that matches the aptNumber
    return this.originalAppointments.find(apt => apt.appointment_code === aptNumber) || null;
  }

  // Reschedule Modal Event Handlers
  onRescheduleModalClose(): void {
    this.isRescheduleModalVisible = false;
    this.appointmentToReschedule = null;
    this.droppedDate = null;
  }

  onRescheduleUpdate(event: {appointmentId: string, payload: any}): void {
    this.appointmentService.updateAppointment(event.appointmentId, event.payload).subscribe({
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
    // TODO: Call API to update appointment
    this.isRescheduleModalVisible = false;
    this.appointmentToReschedule = null;
    this.droppedDate = null;
    // Refresh appointments after update
    this.loadAppointments();
  }

  // Cancel Modal Event Handlers
  onCancelConfirm(appointment: Appointment): void {
    this.isCancelModalVisible = false;
    this.isCancellationReasonModalVisible = true;
  }

  onCancelModalClose(): void {
    this.isCancelModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancelReasonSubmit(event: {item: Appointment | any, reason: string}): void {
    console.log('Cancel reason submitted:', event);
    this.isCancellationReasonModalVisible = false;
    this.isCancellationSuccessModalVisible = true;
  }

  onCancellationReasonModalClose(): void {
    this.isCancellationReasonModalVisible = false;
    this.appointmentToCancel = null;
  }

  onCancellationSuccessModalOkay(): void {
    this.isCancellationSuccessModalVisible = false;
    this.appointmentToCancel = null;
    // Refresh appointments after cancellation
    this.loadAppointments();
  }

  onCancellationSuccessModalCreateAnother(): void {
    this.isCancellationSuccessModalVisible = false;
    this.appointmentToCancel = null;
    // TODO: Navigate to create appointment page or open create modal
    console.log('Create another appointment');
  }

  onCancellationSuccessModalClose(): void {
    this.isCancellationSuccessModalVisible = false;
    this.appointmentToCancel = null;
  }

  ngOnDestroy(): void {
    // Clean up tooltip timeout to prevent memory leaks
    if (this.tooltipHideTimeout) {
      clearTimeout(this.tooltipHideTimeout);
      this.tooltipHideTimeout = null;
    }
    this.hideEventTooltip();
    
    // Clean up drag tooltip timeout
    if (this.dragTooltipHideTimeout) {
      clearTimeout(this.dragTooltipHideTimeout);
      this.dragTooltipHideTimeout = null;
    }
    this.hideDragTooltip();
    
    // Remove mouse move listener
    document.removeEventListener('mousemove', this.handleDragMouseMove.bind(this));
    
    // Clean up location subscription
    this.locationsSubscription.unsubscribe();
  }

  // Debug method to test expansion for a specific date
  testExpansion(dateStr: string): void {
    console.log(`Testing expansion for ${dateStr}`);
    console.log(`Events for this date:`, this.getEventsForDate(dateStr));
    console.log(`Is currently expanded:`, this.isDayExpanded(dateStr));
    this.toggleDayExpansion(dateStr);
  }

  private renderEventContent(arg: any): any {
    const event = arg.event;
    const viewType = this.calendarComponent?.getApi()?.view.type;
    const isTimeView = viewType === 'timeGridDay' || viewType === 'timeGridWeek' || viewType === 'timeGridWorkWeek';
    const isMonthView = viewType === 'dayGridMonth';
    const isOverflow = event.extendedProps.isOverflow;
    
    // Check if this event is in an expanded day
    const eventDate = event.start ? event.start.toISOString().split('T')[0] : event.date;
    const isInExpandedDay = this.isDayExpanded(eventDate);
    
    // For overflow events, show special styling
    if (isOverflow) {
      return {
        html: `
          <div class="fc-event-main">
            <div class="fc-event-title overflow-title">${event.title}</div>
          </div>
        `
      };
    }
    
    // For month view or expanded days, show only the appointment number
    if (isMonthView || isInExpandedDay) {
      return {
        html: `
          <div class="fc-event-main">
            <div class="fc-event-title">${event.title}</div>
          </div>
        `
      };
    }
    
    // For week and day views, show time and appointment number
    if (isTimeView) {
      const timeRange = event.extendedProps.time || '';
      const appointmentNumber = event.title;
      
      // Only show time if it exists, is not empty, and duration is greater than 1 hour
      if (timeRange && timeRange.trim() !== '' && this.isDurationGreaterThanOneHour(timeRange)) {
        return {
          html: `
            <div class="fc-event-main">
              <div class="fc-event-time">${timeRange}</div>
              <div class="fc-event-title time-move">${appointmentNumber}</div>
            </div>
          `
        };
      } else {
        // Fallback if no time is available or duration is 1 hour or less
        return {
          html: `
            <div class="fc-event-main">
              <div class="fc-event-title">${appointmentNumber}</div>
            </div>
          `
        };
      }
    }
    
    // Fallback for other views
    return {
      html: `
        <div class="fc-event-main">
          <div class="fc-event-title">${event.title}</div>
        </div>
      `
    };
  }

  // Method to handle day cell mounting and add expanded class
  private handleDayCellMount(args: any): void {
    const dateStr = args.date.toISOString().split('T')[0];
    const eventsContainer = args.el.querySelector('.fc-daygrid-day-events');
    
    if (eventsContainer && this.isDayExpanded(dateStr)) {
      eventsContainer.classList.add('expanded');
    }
  }

  // Drag and drop event handlers
  handleEventDragStart(dragInfo: any): void {
    const event = dragInfo.event;
    const eventProps = event.extendedProps;
    
    // Don't allow dragging overflow events
    if (eventProps.isOverflow) {
      dragInfo.jsEvent.preventDefault();
      return;
    }
    
    // Don't allow dragging completed or cancelled appointments
    if (eventProps.status === 'completed' || eventProps.status === 'cancelled') {
      dragInfo.jsEvent.preventDefault();
      return;
    }
    
    // Close any open tooltips when dragging starts
    this.hideEventTooltip();
    
    // Close any expanded day overlays when dragging starts
    this.expandedDays.clear();
    this.refreshCalendarEvents();
    
    // Add dragging class for visual feedback
    const eventElement = dragInfo.el;
    if (eventElement) {
      eventElement.classList.add('dragging');
    }
    
    // Set drag state and show drag tooltip
    this.isDragging = true;
    this.draggedEvent = event;
    this.showDragTooltip(eventProps);
    
    // Add mouse move listener for drag tooltip
    document.addEventListener('mousemove', this.handleDragMouseMove.bind(this));
    
    console.log('Event drag started:', eventProps.aptNumber);
  }

  handleEventDragStop(dragInfo: any): void {
    const event = dragInfo.event;
    const eventProps = event.extendedProps;
    
    // Remove dragging class
    const eventElement = dragInfo.el;
    if (eventElement) {
      eventElement.classList.remove('dragging');
    }
    
    // Clear drag state and hide drag tooltip
    this.isDragging = false;
    this.draggedEvent = null;
    this.hideDragTooltip();
    
    // Remove mouse move listener
    document.removeEventListener('mousemove', this.handleDragMouseMove.bind(this));
    
    console.log('Event drag stopped:', eventProps.aptNumber);
  }

  private showDragTooltip(eventProps: any): void {
    // Clear any pending hide timeout
    if (this.dragTooltipHideTimeout) {
      clearTimeout(this.dragTooltipHideTimeout);
      this.dragTooltipHideTimeout = null;
    }
    
    // Remove existing drag tooltip
    this.hideDragTooltip();
    
    // Create drag tooltip container
    const tooltipContainer = document.createElement('div');
    tooltipContainer.className = 'drag-tooltip-container';
    tooltipContainer.style.position = 'fixed';
    tooltipContainer.style.left = '-9999px';
    tooltipContainer.style.top = '-9999px';
    tooltipContainer.style.zIndex = '1060';
    
    // Create drag tooltip content
    const tooltip = document.createElement('div');
    tooltip.className = 'drag-tooltip';
    
    // Format time duration
    const timeString = eventProps.time || 'Time not available';
    
    tooltip.innerHTML = `
      <div class="drag-tooltip-content">
        ${timeString}
      </div>
    `;
    
    tooltipContainer.appendChild(tooltip);
    document.body.appendChild(tooltipContainer);
    
    // Position tooltip after a brief delay
    setTimeout(() => {
      this.positionDragTooltip(tooltipContainer);
    }, 10);
  }

  private positionDragTooltip(tooltipContainer: HTMLElement): void {
    const tooltip = tooltipContainer.querySelector('.drag-tooltip') as HTMLElement;
    if (!tooltip) return;
    
    // Get mouse position (we'll update this in the mouse move handler)
    const mouseX = this.lastMouseX || 0;
    const mouseY = this.lastMouseY || 0;
    
    // Reset tooltip position to measure properly
    tooltipContainer.style.left = '0px';
    tooltipContainer.style.top = '0px';
    tooltipContainer.style.visibility = 'hidden';
    
    // Force reflow
    tooltipContainer.offsetHeight;
    
    const tooltipRect = tooltip.getBoundingClientRect();
    tooltipContainer.style.visibility = 'visible';
    
    // Position tooltip below and slightly to the right of mouse cursor
    const margin = 10;
    let leftPos = mouseX + 15;
    let topPos = mouseY + 15;
    
    // Ensure tooltip doesn't go off screen
    if (leftPos + tooltipRect.width > window.innerWidth - margin) {
      leftPos = mouseX - tooltipRect.width - 15;
    }
    
    if (topPos + tooltipRect.height > window.innerHeight - margin) {
      topPos = mouseY - tooltipRect.height - 15;
    }
    
    tooltipContainer.style.position = 'fixed';
    tooltipContainer.style.left = `${Math.round(leftPos)}px`;
    tooltipContainer.style.top = `${Math.round(topPos)}px`;
  }

  private handleDragMouseMove(event: MouseEvent): void {
    if (!this.isDragging) return;
    
    // Store mouse position
    this.lastMouseX = event.clientX;
    this.lastMouseY = event.clientY;
    
    // Update drag tooltip position
    const tooltipContainer = document.querySelector('.drag-tooltip-container') as HTMLElement;
    if (tooltipContainer) {
      this.positionDragTooltip(tooltipContainer);
    }
  }

  private hideDragTooltip(): void {
    // Clear any pending hide timeout
    if (this.dragTooltipHideTimeout) {
      clearTimeout(this.dragTooltipHideTimeout);
      this.dragTooltipHideTimeout = null;
    }
    
    const tooltip = document.querySelector('.drag-tooltip-container');
    if (tooltip) {
      tooltip.remove();
    }
  }

  handleEventDrop(dropInfo: any): void {
    const event = dropInfo.event;
    const eventProps = event.extendedProps;
    const newDate = dropInfo.event.start;
    
    // Don't allow dropping overflow events
    if (eventProps.isOverflow) {
      dropInfo.revert();
      return;
    }
    
    // Don't allow dropping completed or cancelled appointments
    if (eventProps.status === 'completed' || eventProps.status === 'cancelled') {
      dropInfo.revert();
      return;
    }
    
    console.log('Event dropped:', eventProps.aptNumber, 'to date:', newDate);
    
    // Find the appointment to reschedule
    const appointment = this.findAppointmentByAptNumber(eventProps.aptNumber);
    if (appointment) {
      this.appointmentToReschedule = appointment;
      // Pass the dropped date to the reschedule modal
      this.droppedDate = newDate;
      this.isRescheduleModalVisible = true;
    }
    
    // Revert the drop to keep the original position until confirmed
    dropInfo.revert();
  }

  // Handle event drop revert (when drop is cancelled)
  handleEventDropRevert(dropInfo: any): void {
    // Clear drag state and hide drag tooltip when drop is reverted
    this.isDragging = false;
    this.draggedEvent = null;
    this.hideDragTooltip();
    
    // Remove mouse move listener
    document.removeEventListener('mousemove', this.handleDragMouseMove.bind(this));
  }

  // Search filtering methods
  private applySearchFilter(): void {
    // Always use original appointments and let the processEventsForDisplay handle the opacity
    this.appointments = this.transformAppointments(this.originalAppointments);
    
    // Refresh calendar events to update the display
    if (this.calendarComponent && this.calendarComponent.getApi()) {
      this.refreshCalendarEvents();
    }
  }

  private matchesSearchTerm(appointment: Appointment, searchTerm: string): boolean {
    const term = searchTerm.toLowerCase().trim();
    
    // Search in appointment code
    if (appointment.appointment_code?.toLowerCase().includes(term)) {
      return true;
    }
    
    // Search in customer name
    if (appointment.customer_name?.toLowerCase().includes(term)) {
      return true;
    }
    
    // Search in package name
    if (appointment.package_name?.toLowerCase().includes(term)) {
      return true;
    }
    
    // Search in vehicle make/model
    if (appointment.vehicle_make?.toLowerCase().includes(term)) {
      return true;
    }
    if (appointment.vehicle_model?.toLowerCase().includes(term)) {
      return true;
    }
    
    // Search in employee name
    if (appointment.employee_name?.toLowerCase().includes(term)) {
      return true;
    }
    
    return false;
  }

  private matchesSearchTermForEvent(event: EventInput, searchTerm: string): boolean {
    const term = searchTerm.toLowerCase().trim();
    const eventProps = event.extendedProps as any;
    
    // Check if the event's appointment code contains the search term
    if (eventProps?.aptNumber?.toLowerCase().includes(term)) {
      return true;
    }
    
    // Check other searchable fields
    if (eventProps?.customerName?.toLowerCase().includes(term)) {
      return true;
    }
    if (eventProps?.packageName?.toLowerCase().includes(term)) {
      return true;
    }
    if (eventProps?.vehicleMake?.toLowerCase().includes(term)) {
      return true;
    }
    if (eventProps?.vehicleModel?.toLowerCase().includes(term)) {
      return true;
    }
    if (eventProps?.employeeName?.toLowerCase().includes(term)) {
      return true;
    }
    
    return false;
  }
}
