import { Component, OnInit, OnDestroy } from '@angular/core';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { AppointmentsCardsComponent } from '../components/appointments-cards/appointments-cards.component';
import { AppointmentsToolbarComponent } from '../components/appointments-toolbar/appointments-toolbar.component';
import { AppointmentsTableComponent } from '../components/appointments-table/appointments-table.component';
import { AppointmentsCalendarComponent } from '../components/appointments-calendar/appointments-calendar.component';
import { ScheduleAppointmentModalComponent } from '../components/schedule-appointment-modal/schedule-appointment-modal.component';
import { FilterOptions } from '../components/appointments-filter-modal/appointments-filter-modal.component';
import { CommonModule } from '@angular/common';
import { ProfileService } from '../services/profile.service';
import { PackageService } from '../services/package.service';
import { AppointmentService } from '../services/appointment.service';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-admin-appointments',
  imports: [SideNavComponent, HeaderComponent, AppointmentsCardsComponent, AppointmentsToolbarComponent, AppointmentsTableComponent, AppointmentsCalendarComponent, ScheduleAppointmentModalComponent, CommonModule],
  templateUrl: './admin-appointments.component.html',
  styleUrl: './admin-appointments.component.scss'
})
export class AdminAppointmentsComponent implements OnInit, OnDestroy {
  
  // Appointment data from service
  todaysAppointments: number = 0;
  completedAppointments: number = 0;
  pendingAppointments: number = 0;

  // Toolbar state
  currentView: 'list' | 'calendar' = 'list';
  currentLocation: string = '';
  currentLocationLabels: string[] = []; // Store selected location labels
  searchTerm: string = '';
  activeFilters: FilterOptions | null = null;

  // Search debouncing
  private searchSubject = new Subject<string>();

  // Link navigation (non-tab) state
  navLinks: { label: string; value: 'today' | 'upcoming' | 'past' }[] = [
    { label: 'Today', value: 'today' },
    { label: "Upcoming", value: 'upcoming' },
    { label: 'Past', value: 'past' },
   
  ];
  activeNav: 'today' | 'upcoming' | 'past' = 'today';

  // Modal state
  showScheduleAppointmentModal: boolean = false;

  // Subscription management
  private locationsSubscription: Subscription = new Subscription();

  constructor(
    private profileService: ProfileService,
    private packageService: PackageService,
    private appointmentService: AppointmentService
  ) {}

  ngOnInit(): void {
    // Load locations and packages for filter mapping
    this.profileService.loadLocations();
    this.packageService.loadPackages();

    // Subscribe to locations and set default location
    this.locationsSubscription = this.profileService.locations$.subscribe(
      (locations) => {
        if (locations.length > 0 && !this.currentLocation) {
          // Set the first location as default
          this.currentLocation = locations[0].id;
          this.currentLocationLabels = [locations[0].branch];
          console.log('📍 Default location set to:', {
            id: locations[0].id,
            branch: locations[0].branch
          });
          // Trigger location change event to ensure appointments load with the default location
          this.onLocationChanged(this.currentLocationLabels);
        }
      }
    );

    // Load appointment statistics
    this.loadAppointmentStats();

    // Set up search debouncing
    this.searchSubject.pipe(
      debounceTime(300), // Wait 300ms after user stops typing
      distinctUntilChanged() // Only emit if value has changed
    ).subscribe(searchTerm => {
      this.searchTerm = searchTerm;
      console.log('Debounced search term:', searchTerm);
    });
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
    this.locationsSubscription.unsubscribe();
  }

  // Load appointment statistics from service
  private loadAppointmentStats(): void {
    this.appointmentService.getAppointmentStats().subscribe({
      next: (stats) => {
        console.log('📊 Appointment stats loaded:', stats);
        this.todaysAppointments = stats.data.todays_appointments || 0;
        this.completedAppointments = stats.data.completed || 0;
        this.pendingAppointments = stats.data.pending || 0;
      },
      error: (error) => {
        console.error('❌ Error loading appointment stats:', error);
        // Fallback to individual API calls if stats endpoint is not available
        this.loadIndividualStats();
      }
    });
  }

  // Fallback method to load individual statistics
  private loadIndividualStats(): void {
    // Load today's appointments
    this.appointmentService.getTodaysAppointments().subscribe({
      next: (response) => {
        this.todaysAppointments = response.length || 0;
        console.log('📅 Today\'s appointments loaded:', this.todaysAppointments);
      },
      error: (error) => {
        console.error('❌ Error loading today\'s appointments:', error);
      }
    });

    // Load completed appointments
    this.appointmentService.getCompletedAppointments().subscribe({
      next: (response) => {
        this.completedAppointments = response.length || 0;
        console.log('✅ Completed appointments loaded:', this.completedAppointments);
      },
      error: (error) => {
        console.error('❌ Error loading completed appointments:', error);
      }
    });

    // Load pending appointments
    this.appointmentService.getPendingAppointments().subscribe({
      next: (response) => {
        this.pendingAppointments = response.length || 0;
        console.log('⏳ Pending appointments loaded:', this.pendingAppointments);
      },
      error: (error) => {
        console.error('❌ Error loading pending appointments:', error);
      }
    });
  }

  // Getter methods for card data
  get todaysAppointmentsCount(): string {
    return this.todaysAppointments.toString();
  }

  get completedAppointmentsCount(): string {
    return this.completedAppointments.toString();
  }

  get pendingAppointmentsCount(): string {
    return this.pendingAppointments.toString();
  }

  // Toolbar event handlers
  onSearchChanged(searchTerm: string): void {
    // Use the search subject for debouncing
    this.searchSubject.next(searchTerm);
  }

  onViewChanged(view: 'list' | 'calendar'): void {
    this.currentView = view;
    console.log('View changed to:', view);
    this.currentLocation = '';
    this.currentLocationLabels = [];
    // Both table and calendar views support location filtering
  }

  onLocationChanged(locationLabels: string[]): void {
    this.currentLocationLabels = locationLabels;
    // For backward compatibility, keep the first location as currentLocation
    this.currentLocation = locationLabels.length > 0 ? locationLabels[0] : '';
    console.log('Location changed to:', locationLabels);
    // The calendar component will automatically reload appointments when currentLocationLabels changes
    // due to the ngOnChanges lifecycle hook in the calendar component
  }

  onFilterClicked(): void {
    console.log('Filter button clicked');
    // Filter modal is handled by the toolbar component
  }

  onFiltersApplied(filters: FilterOptions): void {
    console.log('🎛️ Appointments Component - Filters received from toolbar:', filters);
    this.activeFilters = filters;
    console.log('🎛️ Appointments Component - activeFilters updated to:', this.activeFilters);
    console.log('🎛️ This should trigger ngOnChanges in the table component...');
  }

  onFiltersCleared(): void {
    this.activeFilters = null;
    console.log('Filters cleared');
    // Implement clear filter logic here - this would typically trigger a service call
    // to fetch all appointments without any filters
  }

  onLocationSelectionFromModal(locationLabels: string[]): void {
    console.log('📍 Appointments Component - Location selection changed in modal:', locationLabels);
    // Update the current location selections
    this.currentLocationLabels = locationLabels;
    // For backward compatibility, keep the first location as currentLocation
    this.currentLocation = locationLabels.length > 0 ? locationLabels[0] : '';
    console.log('📍 Appointments Component - Updated location state:', {
      currentLocation: this.currentLocation,
      currentLocationLabels: this.currentLocationLabels
    });
  }

  // Link navigation handlers
  onNavSelect(value: 'today' | 'upcoming' | 'past'): void {
    this.activeNav = value;
    console.log('📅 Navigation changed to:', value);
    console.log('📅 This will trigger ngOnChanges in the table component with activeNav:', this.activeNav);
    // The table component will automatically reload appointments with the new date filter
  }

  // Modal handlers
  openScheduleAppointmentModal(): void {
    this.showScheduleAppointmentModal = true;
  }

  closeScheduleAppointmentModal(): void {
    this.showScheduleAppointmentModal = false;
  }
}
