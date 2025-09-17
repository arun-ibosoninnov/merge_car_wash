import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { AppointmentsCardsComponent } from '../components/appointments-cards/appointments-cards.component';
import { AppointmentsToolbarComponent } from '../components/appointments-toolbar/appointments-toolbar.component';
import { AppointmentsTableComponent } from '../components/appointments-table/appointments-table.component';
import { AppointmentsCalendarComponent } from '../components/appointments-calendar/appointments-calendar.component';
import { ScheduleAppointmentModalComponent } from '../components/schedule-appointment-modal/schedule-appointment-modal.component';
import { FilterOptions } from '../components/appointments-filter-modal/appointments-filter-modal.component';
import { ProfileService } from '../services/profile.service';
import { PackageService } from '../services/package.service';
import { AppointmentService } from '../services/appointment.service';
import { RoleService } from '../services/role.service';
import { UserRole } from '../shared/types/role.interface';

@Component({
  selector: 'app-appointments',
  imports: [SideNavComponent, HeaderComponent, AppointmentsCardsComponent, AppointmentsToolbarComponent, AppointmentsTableComponent, AppointmentsCalendarComponent, ScheduleAppointmentModalComponent, CommonModule],
  templateUrl: './appointments.component.html',
  styleUrl: './appointments.component.scss'
})
export class AppointmentsComponent implements OnInit, OnDestroy {
  // Services
  private readonly profileService = inject(ProfileService);
  private readonly packageService = inject(PackageService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly roleService = inject(RoleService);

  // Appointment data
  todaysAppointments = 0;
  completedAppointments = 0;
  pendingAppointments = 0;

  // Toolbar state
  currentView: 'list' | 'calendar' = 'calendar';
  currentLocation = '';
  currentLocationLabels: string[] = [];
  searchTerm = '';
  activeFilters: FilterOptions | null = null;

  // Search debouncing
  private readonly searchSubject = new Subject<string>();

  // Navigation state
  readonly navLinks: { label: string; value: 'today' | 'upcoming' | 'past' }[] = [
    { label: 'Today', value: 'today' },
    { label: 'Upcoming', value: 'upcoming' },
    { label: 'Past', value: 'past' }
  ];
  activeNav: 'today' | 'upcoming' | 'past' = 'today';

  // Modal state
  showScheduleAppointmentModal = false;

  // Subscription management
  private locationsSubscription = new Subscription();

  get isAdminUser(): boolean {
    return this.roleService.getCurrentUserRole() === UserRole.ADMIN;
  }

  ngOnInit(): void {
    this.initializeServices();
    this.setupSearchDebouncing();
    this.loadAppointmentStats();
  }

  private initializeServices(): void {
    this.profileService.loadLocations();
    this.packageService.loadPackages();

    this.locationsSubscription = this.profileService.locations$.subscribe(
      (locations) => {
        if (locations.length > 0 && !this.currentLocation) {
          this.currentLocation = locations[0].id;
          this.currentLocationLabels = [locations[0].branch];
          this.onLocationChanged(this.currentLocationLabels);
        }
      }
    );
  }

  private setupSearchDebouncing(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(searchTerm => {
      this.searchTerm = searchTerm;
    });
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
    this.locationsSubscription.unsubscribe();
  }

  private loadAppointmentStats(): void {
    this.appointmentService.getAppointmentStats().subscribe({
      next: (stats) => {
        this.todaysAppointments = stats.todaysCount || 0;
        this.completedAppointments = stats.completedCount || 0;
        this.pendingAppointments = stats.pendingCount || 0;
      },
      error: () => {
        this.loadIndividualStats();
      }
    });
  }

  private loadIndividualStats(): void {
    this.appointmentService.getTodaysAppointments().subscribe({
      next: (response) => {
        this.todaysAppointments = response.length || 0;
      }
    });

    this.appointmentService.getCompletedAppointments().subscribe({
      next: (response) => {
        this.completedAppointments = response.length || 0;
      }
    });

    this.appointmentService.getPendingAppointments().subscribe({
      next: (response) => {
        this.pendingAppointments = response.length || 0;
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
    this.currentLocation = '';
    this.currentLocationLabels = [];
  }

  onLocationChanged(locationLabels: string[]): void {
    this.currentLocationLabels = locationLabels;
    this.currentLocation = locationLabels.length > 0 ? locationLabels[0] : '';
  }

  onFilterClicked(): void {
    // Filter modal is handled by the toolbar component
  }

  onFiltersApplied(filters: FilterOptions): void {
    this.activeFilters = filters;
  }

  onFiltersCleared(): void {
    this.activeFilters = null;
  }

  onLocationSelectionFromModal(locationLabels: string[]): void {
    this.currentLocationLabels = locationLabels;
    this.currentLocation = locationLabels.length > 0 ? locationLabels[0] : '';
  }

  onNavSelect(value: 'today' | 'upcoming' | 'past'): void {
    this.activeNav = value;
  }

  // Modal handlers
  openScheduleAppointmentModal(): void {
    this.showScheduleAppointmentModal = true;
  }

  closeScheduleAppointmentModal(): void {
    this.showScheduleAppointmentModal = false;
  }
}
