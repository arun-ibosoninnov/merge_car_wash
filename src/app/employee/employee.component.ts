import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { HostListener } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { OverlayPanelModule } from 'primeng/overlaypanel';
import { RadioButtonModule } from 'primeng/radiobutton';
import { CheckboxModule } from 'primeng/checkbox';
import { EmployeeService } from './services/employee.service';
import { LocationService } from '../services/location.service';
import { 
  Employee, 
  EmployeeStats, 
  EmployeeFilters, 
  StatusFilters,
  Shift,
  ShiftStats,
  TabType,
  ShiftSchedule,
  ShiftScheduleFilters,
  EmployeeReward,
  RewardStats,
  RewardFilters
} from './models/employee.models';
import { LocationOption } from '../shared/types';
import { PaginationBarComponent, PaginationData } from '../shared/components/pagination-bar/pagination-bar.component';
import { SuccessModalComponent, SuccessModalData } from '../shared/components/success-modal/success-modal.component';
import { ConfirmationModalComponent, ConfirmationModalData } from '../shared/components/confirmation-modal/confirmation-modal.component';
import { ScheduleShiftModalComponent, ScheduleShiftData } from '../shared/components/schedule-shift-modal/schedule-shift-modal.component';
import { AddEmployeeModalComponent, AddEmployeeFormData } from './components/add-employee-modal/add-employee-modal.component';
import { EmployeeProfileModalComponent } from './components/employee-profile-modal/employee-profile-modal.component';
import { EmployeeFilterModalComponent, EmployeeFilterData } from './components/employee-filter-modal/employee-filter-modal.component';
import { AddShiftModalComponent, AddShiftFormData } from './components/add-shift-modal/add-shift-modal.component';
import { RewardSettingsModalComponent } from '../components/reward-settings-modal/reward-settings-modal.component';
import { BreakSettingsModalComponent } from '../components/break-settings-modal/break-settings-modal.component';

@Component({
  selector: 'app-employee',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SideNavComponent,
    HeaderComponent,
    ToastModule,
    OverlayPanelModule,
    RadioButtonModule,
    CheckboxModule,
    PaginationBarComponent,
    SuccessModalComponent,
    ConfirmationModalComponent,
    ScheduleShiftModalComponent,
    AddEmployeeModalComponent,
    EmployeeProfileModalComponent,
    EmployeeFilterModalComponent,
    AddShiftModalComponent,
    RewardSettingsModalComponent,
    BreakSettingsModalComponent
  ],
  templateUrl: './employee.component.html',
  styleUrls: ['./employee.component.scss']
})
export class EmployeeComponent implements OnInit, AfterViewInit {
  @ViewChild('employeeTableScrollWrapper') employeeTableScrollWrapper!: ElementRef;
  @ViewChild('shiftTableScrollWrapper') shiftTableScrollWrapper!: ElementRef;
  @ViewChild('locationFilterPanel') locationFilterPanel!: any;
  @ViewChild('statusFilterPanel') statusFilterPanel!: any;
  
  currentLocation: string = 'Harlem';
  searchTerm: string = '';
  selectedLocation: string = '';
  itemsPerPage: number = 10;
  currentPage: number = 1;
  totalItems: number = 0;
  totalPages: number = 1;
  filteredEmployees: Employee[] = [];
  activeActionsDropdown: string | null = null;

  employeeStats: EmployeeStats[] = [];
  employees: Employee[] = [];

  // Shift-related properties
  shifts: Shift[] = [];
  filteredShifts: Shift[] = [];
  shiftStats: ShiftStats[] = [];
  activeShiftActionsDropdown: string | null = null;

  // Tab management
  activeTab: 'employees' | 'shifts' | 'shift-schedule' | 'rewards' = 'employees';

  // Reward-related properties
  rewards: EmployeeReward[] = [];
  filteredRewards: EmployeeReward[] = [];
  rewardStats: RewardStats[] = [];
  rewardsSearchTerm: string = '';
  selectedRewardPeriod: string = 'All Time';
  showRewardPeriodDropdown: boolean = false;

  // Add Employee Modal
  showAddEmployeeModal: boolean = false;

  // Employee Profile Modal
  showEmployeeProfileModal: boolean = false;
  selectedEmployee: Employee | null = null;

  // Filter Modal
  showFilterModal: boolean = false;
  currentFilters: EmployeeFilterData = {
    locations: [],
    status: null
  };

  // Add Shift Modal
  showAddShiftModal: boolean = false;
  
  // Transition states for smooth modal flow
  isTransitioning: boolean = false;

  // Filter state
  isLocationFilterOpen = false;
  selectedLocationFilters: string[] = [];
  isStatusFilterOpen = false;
  selectedStatusFilters: string[] = [];

  // Filter options
  locationOptions: LocationOption[] = [];

  statusOptions = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' }
  ];
  
  // Success Modal
  showSuccessModal: boolean = false;
  successModalData: SuccessModalData = {
    title: 'Shift Added!',
    description: 'A new shift has been created successfully! You can edit the shift timings anytime.',
    buttonText: 'Okay',
    showTimeInfo: false
  };

  // Confirmation Modal
  showConfirmationModal: boolean = false;
  confirmationModalData: ConfirmationModalData = {
    title: 'Delete Shift?',
    description: 'Are you sure you want to delete this shift? This action cannot be undone.',
    cancelText: 'Cancel',
    confirmText: 'Delete Shift',
    imageSrc: 'assets/images/empty_screen.png',
    imageAlt: 'Delete confirmation illustration',
    showTimeInfo: false,
    timeInfo: ''
  };
  shiftToDelete: Shift | null = null;
  
  get paginationData(): PaginationData {
    return {
      currentPage: this.currentPage,
      totalPages: this.totalPages,
      totalItems: this.totalItems,
      itemsPerPage: this.itemsPerPage
    };
  }
  
  filters: EmployeeFilters = {
    status: {
      active: false,
      inactive: false
    },
    location: {
      mainBranch: false,
      downtownBranch: false
    }
  };
  
  // Dropdown functionality
  openDropdownId: string | null = null;
  selectedEmployeeForDropdown: Employee | null = null;
  
  // Sorting functionality
  sortColumn: string | null = null;
  sortDirection: 'asc' | 'desc' | 'none' = 'none';
  
  // Status filter functionality
  showStatusFilterModal: boolean = false;
  statusFilters: StatusFilters = {
    active: false,
    inactive: false
  };
  appliedStatusFilters: StatusFilters = {
    active: false,
    inactive: false
  };

  // Shift Schedule properties
  shiftSchedules: ShiftSchedule[] = [];
  filteredShiftSchedules: ShiftSchedule[] = [];
  shiftScheduleSearchTerm: string = '';
  selectedPeriod: string = 'Next Week, Apr 7 - Apr 13';
  tempSelectedPeriod: string = 'Next Week, Apr 7 - Apr 13'; // Temporary selection
  showPeriodDropdown: boolean = false;
  activeShiftScheduleActionsDropdown: string | null = null;

  // Schedule Shift Modal
  showScheduleShiftModal: boolean = false;

  // Drag scrolling properties
  private isDragging: boolean = false;
  private startX: number = 0;
  private scrollLeft: number = 0;
  private lastX: number = 0;
  private velocityX: number = 0;
  private lastMoveTime: number = 0;
  private momentumAnimation: number | null = null;

  constructor(
    public employeeService: EmployeeService,
    private messageService: MessageService,
    private locationService: LocationService
  ) {}

  ngOnInit(): void {
    this.loadEmployees();
    this.loadShifts();
    this.loadShiftSchedules(); // Load shift schedules once on init
    this.loadLocationOptions();
  }

  ngAfterViewInit(): void {
    this.initializeDragScrolling();
  }

  private loadEmployees(): void {
    // Update currentFilters with the new filter values
    const filters = {
      locations: this.selectedLocationFilters.length > 0 ? this.selectedLocationFilters : [],
      status: this.selectedStatusFilters.length === 1 ? this.selectedStatusFilters[0] as 'active' | 'inactive' : null
    };
    
    console.log('Loading employees with filters:', filters);
    console.log('Selected location filters:', this.selectedLocationFilters);
    
    this.employeeService.loadEmployees(this.currentPage, this.itemsPerPage, this.searchTerm, filters).subscribe({
      next: (response) => {
        console.log('Employee response received:', response);
        this.employees = response.employees || [];
        this.filteredEmployees = response.employees || [];
        this.totalItems = response.totalItems || 0;
        this.totalPages = response.totalPages || 1;
        this.updateEmployeeStats();
      },
      error: (error) => {
        console.error('Error loading employees:', error);
        // Set default values to prevent UI errors
        this.employees = [];
        this.filteredEmployees = [];
        this.totalItems = 0;
        this.totalPages = 1;
        this.updateEmployeeStats();
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'A technical error occurred. Please try again.'
        });
      }
    });
  }

  private loadLocationOptions(): void {
    this.locationService.loadLocations();
    this.locationService.locations$.subscribe({
      next: (locations) => {
        this.locationOptions = this.locationService.getLocationOptions();
        console.log('Location options loaded:', this.locationOptions);
      },
      error: (error) => {
        console.error('Error loading location options:', error);
        this.locationOptions = [];
      }
    });
  }

  private updateEmployeeStats(): void {
    this.employeeStats = this.employeeService.calculateEmployeeStats(this.employees);
  }

  private loadShifts(): void {
    this.employeeService.loadShifts().subscribe({
      next: (shifts) => {
        console.log('Shifts response received:', shifts);
        this.shifts = shifts || [];
        this.filteredShifts = shifts || [];
        this.shiftStats = this.employeeService.calculateShiftStats(shifts || []);
      },
      error: (error) => {
        console.error('Error loading shifts:', error);
        // Set default values to prevent UI errors
        this.shifts = [];
        this.filteredShifts = [];
        this.shiftStats = this.employeeService.calculateShiftStats([]);
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'A technical error occurred. Please try again.'
        });
      }
    });
  }

  // Tab management methods
  setActiveTab(tab: 'employees' | 'shifts' | 'shift-schedule' | 'rewards'): void {
    this.activeTab = tab;
    this.resetFilters();
    
    // Only load rewards when switching to rewards tab (shift-schedule now loads on init)
    if (tab === 'rewards') {
      this.loadRewards();
    }
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.currentFilters = { locations: [], status: null };
    this.currentPage = 1;
  }

  // Filter Modal Methods
  openFilterModal(): void {
    this.showFilterModal = true;
  }

  closeFilterModal(): void {
    this.showFilterModal = false;
  }

  onApplyFilters(filterData: EmployeeFilterData): void {
    this.currentFilters = filterData;
    this.currentPage = 1; // Reset to first page when applying filters
    this.loadEmployees();
  }

  private initializeDragScrolling(): void {
    // Initialize drag scrolling for employee table
    if (this.employeeTableScrollWrapper?.nativeElement) {
      this.setupDragScrolling(this.employeeTableScrollWrapper.nativeElement);
    }
    
    // Initialize drag scrolling for shift table
    if (this.shiftTableScrollWrapper?.nativeElement) {
      this.setupDragScrolling(this.shiftTableScrollWrapper.nativeElement);
    }
  }

  private setupDragScrolling(scrollWrapper: HTMLElement): void {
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
        target.closest('.action-button')) {
      return;
    }

    this.stopMomentumAnimation();

    const scrollWrapper = e.currentTarget as HTMLElement;
    this.isDragging = true;
    this.startX = e.pageX - scrollWrapper.offsetLeft;
    this.lastX = this.startX;
    this.scrollLeft = scrollWrapper.scrollLeft;
    this.velocityX = 0;
    this.lastMoveTime = Date.now();
    scrollWrapper.style.cursor = 'grabbing';
    scrollWrapper.style.userSelect = 'none';
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.isDragging) return;
    e.preventDefault();
    
    const scrollWrapper = e.currentTarget as HTMLElement;
    const x = e.pageX - scrollWrapper.offsetLeft;
    const currentTime = Date.now();
    const timeDelta = currentTime - this.lastMoveTime;
    
    if (timeDelta > 0) {
      this.velocityX = (x - this.lastX) / timeDelta;
    }
    
    const walk = (x - this.startX) * 1.5;
    
    requestAnimationFrame(() => {
      scrollWrapper.scrollLeft = this.scrollLeft - walk;
    });
    
    this.lastX = x;
    this.lastMoveTime = currentTime;
  }

  private handleMouseUp(e: MouseEvent): void {
    if (this.isDragging) {
      const scrollWrapper = e.currentTarget as HTMLElement;
      this.isDragging = false;
      scrollWrapper.style.cursor = 'grab';
      scrollWrapper.style.userSelect = 'auto';
      this.startMomentumScrolling(scrollWrapper);
    }
  }

  private handleTouchStart(e: TouchEvent): void {
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' || 
        target.tagName === 'A' || 
        target.tagName === 'INPUT' || 
        target.tagName === 'SELECT' || 
        target.closest('button') || 
        target.closest('a') || 
        target.closest('.action-button')) {
      return;
    }

    this.stopMomentumAnimation();

    const scrollWrapper = e.currentTarget as HTMLElement;
    this.isDragging = true;
    this.startX = e.touches[0].pageX - scrollWrapper.offsetLeft;
    this.lastX = this.startX;
    this.scrollLeft = scrollWrapper.scrollLeft;
    this.velocityX = 0;
    this.lastMoveTime = Date.now();
  }

  private handleTouchMove(e: TouchEvent): void {
    if (!this.isDragging) return;
    e.preventDefault();
    
    const scrollWrapper = e.currentTarget as HTMLElement;
    const x = e.touches[0].pageX - scrollWrapper.offsetLeft;
    const currentTime = Date.now();
    const timeDelta = currentTime - this.lastMoveTime;
    
    if (timeDelta > 0) {
      this.velocityX = (x - this.lastX) / timeDelta;
    }
    
    const walk = (x - this.startX) * 1.5;
    
    requestAnimationFrame(() => {
      scrollWrapper.scrollLeft = this.scrollLeft - walk;
    });
    
    this.lastX = x;
    this.lastMoveTime = currentTime;
  }

  private handleTouchEnd(e: TouchEvent): void {
    if (this.isDragging) {
      const scrollWrapper = e.currentTarget as HTMLElement;
      this.isDragging = false;
      this.startMomentumScrolling(scrollWrapper);
    }
  }

  private startMomentumScrolling(scrollWrapper: HTMLElement): void {
    const minVelocity = 0.1;
    if (Math.abs(this.velocityX) < minVelocity) {
      return;
    }

    let currentVelocity = this.velocityX * 300;
    const friction = 0.95;
    const minVelocityThreshold = 0.5;

    const animate = () => {
      if (Math.abs(currentVelocity) < minVelocityThreshold) {
        this.stopMomentumAnimation();
        return;
      }

      const currentScrollLeft = scrollWrapper.scrollLeft;
      const newScrollLeft = currentScrollLeft - currentVelocity;
      
      const maxScrollLeft = scrollWrapper.scrollWidth - scrollWrapper.clientWidth;
      
      if (newScrollLeft < 0 || newScrollLeft > maxScrollLeft) {
        this.stopMomentumAnimation();
        return;
      }

      scrollWrapper.scrollLeft = newScrollLeft;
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
    this.currentPage = 1;
    this.loadEmployees();
  }



  getStatusClass(status: boolean): string {
    return status ? 'status-active' : 'status-inactive';
  }



  // Pagination methods
  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.loadEmployees();
    }
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadEmployees();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadEmployees();
    }
  }

  onItemsPerPageChange(event: any): void {
    this.itemsPerPage = parseInt(event.target.value);
    this.currentPage = 1;
    this.loadEmployees();
  }

  onPageChange(page: number): void {
    this.goToPage(page);
  }

  onSuccessModalClose(): void {
    this.showSuccessModal = false;
  }



  onConfirmationCancel(): void {
    this.showConfirmationModal = false;
    this.shiftToDelete = null;
  }

  onConfirmationConfirm(): void {
    if (this.shiftToDelete) {
      this.deleteShift(this.shiftToDelete.id);
    }
  }

  deleteShift(shiftId: string): void {
    const myHeaders = new Headers();
    myHeaders.append("Authorization", "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Ijk2N2VjYmQ2LTI5OWYtNDJlZS1iM2YzLWNkOTk2Mjc3MTNjNyIsImVtYWlsIjoiYXJ1bkBpYm9zb25pbm5vdi5jb20iLCJpYXQiOjE3NTY0NDM3MDEsImV4cCI6MTc1NjUzMDEwMX0.Seh2fsQ2RZUhIKImokOMgJ6iFEz9F7F6AmxrgWVyIUE");

    const requestOptions: RequestInit = {
      method: "DELETE",
      headers: myHeaders,
      redirect: "follow" as RequestRedirect
    };

    fetch(`https://api.dev.carwash.iboson.io/api/employee/shift/${shiftId}`, requestOptions)
      .then((response) => response.json())
      .then((result) => {
        console.log(result);
        if (result.status === true) {
          // Close modal and refresh shifts
          this.showConfirmationModal = false;
          this.shiftToDelete = null;
          this.loadShifts(); // Refresh the shifts list
          
          // Show success message (you can add a toast or success modal here)
          console.log('Shift deleted successfully');
        } else {
          console.error('Failed to delete shift:', result.message);
        }
      })
      .catch((error) => {
        console.error('Error deleting shift:', error);
      });
  }

  // Dropdown methods
  toggleDropdown(event: Event, employeeId: string) {
    event.stopPropagation();
    
    if (this.openDropdownId === employeeId) {
      this.openDropdownId = null;
      this.selectedEmployeeForDropdown = null;
    } else {
      this.openDropdownId = employeeId;
      this.selectedEmployeeForDropdown = this.employees.find(employee => employee.id === employeeId) || null;
      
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

  viewEmployee(employee: Employee) {
    this.openDropdownId = null;
    // TODO: Implement view employee functionality
    this.messageService.add({
      severity: 'info',
      summary: 'Coming Soon',
      detail: 'View employee functionality will be implemented soon.'
    });
  }

  editEmployee(employee: Employee) {
    this.openDropdownId = null;
    // TODO: Implement edit employee functionality
    this.messageService.add({
      severity: 'info',
      summary: 'Coming Soon',
      detail: 'Edit employee functionality will be implemented soon.'
    });
  }

  deleteEmployee(employee: Employee) {
    this.openDropdownId = null;
    
    // Show confirmation dialog
    if (confirm(`Are you sure you want to delete ${employee.first_name} ${employee.last_name}?`)) {
      this.employeeService.deleteEmployee(employee.id).subscribe({
        next: (response: any) => {
          if (response.status && response.status_code === 200) {
            this.messageService.add({
              severity: 'success',
              summary: 'Success',
              detail: 'Employee deleted successfully!'
            });
            // Refresh the employee list
            this.loadEmployees();
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Error',
              detail: response.message || 'Failed to delete employee'
            });
          }
        },
        error: (error: any) => {
          console.error('Error deleting employee:', error);
          this.messageService.add({
            severity: 'error',
            summary: 'Error',
            detail: 'Failed to delete employee. Please try again.'
          });
        }
      });
    }
  }

  // Close dropdown when clicking outside
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    
    if (!target.closest('.actions')) {
      this.openDropdownId = null;
    }
    
    if (!target.closest('.status-header')) {
      this.showStatusFilterModal = false;
    }
    
    if (!target.closest('.period-dropdown')) {
      this.showPeriodDropdown = false;
    }
    
    if (!target.closest('.actions-cell')) {
      this.activeShiftScheduleActionsDropdown = null;
    }
  }

  // Status filter methods
  onStatusFilter(event: Event) {
    this.statusFilters = { ...this.appliedStatusFilters };
    this.showStatusFilterModal = true;
    
    setTimeout(() => {
      const statusHeader = (event.target as HTMLElement).closest('.status-header') as HTMLElement;
      const modal = document.querySelector('.status-filter-modal') as HTMLElement;
      
      if (statusHeader && modal) {
        const rect = statusHeader.getBoundingClientRect();
        modal.style.top = `${rect.bottom + 5}px`;
        modal.style.left = `${rect.right}px`;
      }
    });
  }

  closeStatusFilterModal() {
    this.showStatusFilterModal = false;
    this.statusFilters = { ...this.appliedStatusFilters };
  }

  clearStatusFilters() {
    this.statusFilters = {
      active: false,
      inactive: false
    };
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

  // New methods for the updated template
  onSearchChange(): void {
    this.currentPage = 1;
    this.loadEmployees();
  }

  filterEmployees(): void {
    this.currentPage = 1;
    this.loadEmployees();
  }

  onLocationChange(): void {
    this.currentPage = 1;
    this.loadEmployees();
  }

  trackByEmployeeId(index: number, employee: Employee): string {
    return employee.id;
  }

  getEmployeeInitials(firstName: string, lastName: string): string {
    return this.employeeService.getEmployeeInitials(firstName, lastName);
  }

  getEmployeeInitialsFromName(fullName: string): string {
    const names = fullName.split(' ');
    if (names.length >= 2) {
      return (names[0].charAt(0) + names[1].charAt(0)).toUpperCase();
    }
    return fullName.charAt(0).toUpperCase();
  }

  getEmployeeFullName(employee: Employee): string {
    return this.employeeService.getEmployeeFullName(employee);
  }

  getEmployeeId(employee: Employee): string {
    return this.employeeService.getEmployeeId(employee);
  }

  formatPhoneNumber(phoneNumber: string): string {
    return this.employeeService.formatPhoneNumber(phoneNumber);
  }

  toggleActionsDropdown(employeeId: string): void {
    if (this.activeActionsDropdown === employeeId) {
      this.activeActionsDropdown = null;
    } else {
      this.activeActionsDropdown = employeeId;
    }
  }

  onEditEmployee(employee: Employee): void {
    this.activeActionsDropdown = null;
    this.editEmployee(employee);
  }

  onDeleteEmployee(employee: Employee): void {
    this.activeActionsDropdown = null;
    this.deleteEmployee(employee);
  }



  getPaginationInfo(currentPage: number, itemsPerPage: number, totalItems: number): string {
    return this.employeeService.getPaginationInfo(currentPage, itemsPerPage, totalItems);
  }

  goToFirstPage(): void {
    if (this.currentPage !== 1) {
      this.currentPage = 1;
      this.loadEmployees();
    }
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadEmployees();
    }
  }

  goToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadEmployees();
    }
  }

  goToLastPage(): void {
    if (this.currentPage !== this.totalPages) {
      this.currentPage = this.totalPages;
      this.loadEmployees();
    }
  }

  onAddEmployee(): void {
    this.showAddEmployeeModal = true;
  }

  onCloseAddEmployeeModal(): void {
    this.showAddEmployeeModal = false;
  }

  onViewEmployeeProfile(employee: Employee): void {
    this.selectedEmployee = employee;
    this.showEmployeeProfileModal = true;
  }

  onCloseEmployeeProfileModal(): void {
    this.showEmployeeProfileModal = false;
    this.selectedEmployee = null;
  }

  onSaveEmployee(formData: AddEmployeeFormData): void {
    console.log('Employee form data:', formData);
    // The add employee modal already handles the API call internally
    // We just need to refresh the employee list after successful creation
    this.messageService.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Employee created successfully!'
    });
    this.showAddEmployeeModal = false;
    
    // Refresh the employee list to show the newly added employee
    this.loadEmployees();
  }

  // Shift-related methods
  onShiftSearchChange(): void {
    this.filteredShifts = this.employeeService.filterShiftsBySearch(this.shifts, this.searchTerm);
  }

  onShiftStatusFilter(): void {
    this.filteredShifts = this.employeeService.filterShiftsByStatus(this.shifts, this.appliedStatusFilters);
  }

  toggleShiftActionsDropdown(shiftId: string): void {
    if (this.activeShiftActionsDropdown === shiftId) {
      this.activeShiftActionsDropdown = null;
    } else {
      this.activeShiftActionsDropdown = shiftId;
    }
  }

  onEditShift(shift: Shift): void {
    this.activeShiftActionsDropdown = null;
    this.messageService.add({
      severity: 'info',
      summary: 'Coming Soon',
      detail: 'Edit shift functionality will be implemented soon.'
    });
  }

  onDeleteShift(shift: Shift): void {
    this.activeShiftActionsDropdown = null;
    this.shiftToDelete = shift;
    this.showConfirmationModal = true;
  }

     onAddShift(): void {
      this.showAddShiftModal = true;
    }

    onCloseAddShiftModal(): void {
      this.showAddShiftModal = false;
    }

        onSaveShift(formData: AddShiftFormData): void {
      console.log('Shift form data:', formData);
      // TODO: Implement API call to save shift
      this.showAddShiftModal = false;
      this.showSuccessModal = true;
      
      // Refresh the shifts list to show the newly added shift
      this.loadShifts();
   }

   onAddStaff(): void {
     this.messageService.add({
       severity: 'info',
       summary: 'Coming Soon',
       detail: 'Add staff functionality will be implemented soon.'
     });
   }

  trackByShiftId(index: number, shift: Shift): string {
    return shift.id;
  }

  getShiftStatusClass(status: boolean): string {
    return status ? 'status-active' : 'status-inactive';
  }

  formatWorkingDaysTimings(workingDays: string): string {
    if (!workingDays) return '';
    
    // Parse the working days string to extract days and times
    // Expected format: "Monday - Friday 09:00:00 - 15:00:00"
    const parts = workingDays.split(' ');
    
    if (parts.length >= 6) {
      const days = `${parts[0]} - ${parts[2]}`;
      const startTime = this.formatTime(parts[3]);
      const endTime = this.formatTime(parts[5]);
      return `${days} ${startTime} - ${endTime}`;
    } else if (parts.length >= 4) {
      // Handle format like "Monday - Saturday 09:00:00 - 17:00:00"
      const days = `${parts[0]} - ${parts[2]}`;
      const startTime = this.formatTime(parts[3]);
      const endTime = this.formatTime(parts[5] || parts[4]);
      return `${days} ${startTime} - ${endTime}`;
    }
    
    return workingDays;
  }

  formatTime(timeString: string): string {
    if (!timeString) return '';
    
    // Convert "09:00:00" to "9:00 AM"
    const time = timeString.split(':');
    if (time.length >= 2) {
      let hours = parseInt(time[0]);
      const minutes = time[1];
      const period = hours >= 12 ? 'PM' : 'AM';
      
      if (hours === 0) hours = 12;
      else if (hours > 12) hours -= 12;
      
      return `${hours}:${minutes} ${period}`;
    }
    
    return timeString;
  }

  // Shift Schedule methods
  loadShiftSchedules(): void {
    this.employeeService.loadShiftSchedules().subscribe({
      next: (response) => {
        this.shiftSchedules = response;
        this.filteredShiftSchedules = response;
      },
      error: (error) => {
        console.error('Error loading shift schedules:', error);
        this.shiftSchedules = [];
        this.filteredShiftSchedules = [];
        this.messageService.add({
          severity: 'error',
          summary: 'Error',
          detail: 'Failed to load shift schedules. Please try again.'
        });
      }
    });
  }

  onShiftScheduleSearchChange(): void {
    if (!this.shiftScheduleSearchTerm.trim()) {
      this.filteredShiftSchedules = this.shiftSchedules;
    } else {
      this.filteredShiftSchedules = this.shiftSchedules.filter(schedule =>
        schedule.employee_name.toLowerCase().includes(this.shiftScheduleSearchTerm.toLowerCase()) ||
        schedule.shift_name.toLowerCase().includes(this.shiftScheduleSearchTerm.toLowerCase())
      );
    }
  }

  togglePeriodDropdown(): void {
    this.showPeriodDropdown = !this.showPeriodDropdown;
    if (this.showPeriodDropdown) {
      // Reset temporary selection to current selection when opening dropdown
      this.tempSelectedPeriod = this.selectedPeriod;
    }
  }

  selectPeriod(period: string): void {
    this.tempSelectedPeriod = period;
    // Don't close dropdown, let user click Apply or Cancel
  }

  applyPeriodSelection(): void {
    if (!this.isApplyButtonEnabled()) {
      return; // Don't apply if button is disabled
    }
    this.selectedPeriod = this.tempSelectedPeriod;
    this.showPeriodDropdown = false;
    // Here you can add any additional logic for applying the period filter
    console.log('Applied period:', this.selectedPeriod);
  }

  cancelPeriodSelection(): void {
    this.tempSelectedPeriod = this.selectedPeriod; // Reset to current selection
    this.showPeriodDropdown = false;
  }

  clearPeriodSelection(): void {
    this.tempSelectedPeriod = '';
    // Don't close dropdown, let user click Apply or Cancel
  }


  get isRewardsTab(): boolean {
    return this.activeTab === 'rewards';
  }

  getActiveStats(): EmployeeStats[] | ShiftStats[] | RewardStats[] {
    switch (this.activeTab) {
      case 'employees':
        return this.employeeStats;
      case 'shifts':
        return this.shiftStats;
      case 'rewards':
        return this.rewardStats;
      default:
        return this.employeeStats;
    }
  }

  // Reward-related methods
  loadRewards(): void {
    // Mock data for now - will be replaced with API call
    this.rewards = this.getMockRewards();
    this.filteredRewards = [...this.rewards];
    this.updateRewardStats();
  }

  getMockRewards(): EmployeeReward[] {
    return [
      {
        id: '1',
        employee_id: '121',
        employee_name: 'Darlene Robertson',
        employee_code: 'EMP#121',
        profile_image: 'assets/images/avatars/darlene-robertson.jpg',
        total_rewards_earned: 59.99,
        membership_rewards: 119.99,
        single_wash_rewards: 129.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '2',
        employee_id: '124',
        employee_name: 'Ralph Edwards',
        employee_code: 'EMP#124',
        profile_image: 'assets/images/avatars/ralph-edwards.jpg',
        total_rewards_earned: 119.99,
        membership_rewards: 99.99,
        single_wash_rewards: 69.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '3',
        employee_id: '098',
        employee_name: 'Eleanor Pena',
        employee_code: 'EMP#098',
        profile_image: undefined, // Will show initials
        total_rewards_earned: 99.99,
        membership_rewards: 129.99,
        single_wash_rewards: 79.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '4',
        employee_id: '045',
        employee_name: 'Esther Howard',
        employee_code: 'EMP#045',
        profile_image: 'assets/images/avatars/esther-howard.jpg',
        total_rewards_earned: 89.99,
        membership_rewards: 109.99,
        single_wash_rewards: 59.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '5',
        employee_id: '067',
        employee_name: 'Jenny Wilson',
        employee_code: 'EMP#067',
        profile_image: undefined, // Will show initials
        total_rewards_earned: 149.99,
        membership_rewards: 89.99,
        single_wash_rewards: 99.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '6',
        employee_id: '089',
        employee_name: 'Leslie Alexander',
        employee_code: 'EMP#089',
        profile_image: undefined, // Will show initials
        total_rewards_earned: 79.99,
        membership_rewards: 119.99,
        single_wash_rewards: 89.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '7',
        employee_id: '123',
        employee_name: 'Jane Cooper',
        employee_code: 'EMP#123',
        profile_image: 'assets/images/avatars/jane-cooper.jpg',
        total_rewards_earned: 129.99,
        membership_rewards: 99.99,
        single_wash_rewards: 79.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '8',
        employee_id: '156',
        employee_name: 'Floyd Miles',
        employee_code: 'EMP#156',
        profile_image: 'assets/images/avatars/floyd-miles.jpg',
        total_rewards_earned: 109.99,
        membership_rewards: 79.99,
        single_wash_rewards: 119.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '9',
        employee_id: '178',
        employee_name: 'Theresa Webb',
        employee_code: 'EMP#178',
        profile_image: undefined, // Will show initials
        total_rewards_earned: 139.99,
        membership_rewards: 109.99,
        single_wash_rewards: 89.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      },
      {
        id: '10',
        employee_id: '201',
        employee_name: 'Cameron Williamson',
        employee_code: 'EMP#201',
        profile_image: 'assets/images/avatars/cameron-williamson.jpg',
        total_rewards_earned: 99.99,
        membership_rewards: 89.99,
        single_wash_rewards: 109.99,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z'
      }
    ];
  }


  updateRewardStats(): void {
    // Match exact Figma design values
    this.rewardStats = [
      {
        title: 'Total Employees',
        value: '10',
        icon: '/assets/images/doc.png',
        color: 'green'
      },
      {
        title: 'Active',
        value: '8',
        icon: '/assets/images/doc.png',
        color: 'blue'
      },
      {
        title: 'On Leave',
        value: '1',
        icon: '/assets/images/doc.png',
        color: 'purple'
      },
      {
        title: 'Average Rating',
        value: '4.7/5',
        icon: '/assets/images/doc.png',
        color: 'orange'
      }
    ];
  }

  onRewardsSearchChange(): void {
    if (!this.rewardsSearchTerm.trim()) {
      this.filteredRewards = [...this.rewards];
    } else {
      this.filteredRewards = this.rewards.filter(reward =>
        reward.employee_name.toLowerCase().includes(this.rewardsSearchTerm.toLowerCase()) ||
        reward.employee_code.toLowerCase().includes(this.rewardsSearchTerm.toLowerCase())
      );
    }
  }

  toggleRewardPeriodDropdown(): void {
    this.showRewardPeriodDropdown = !this.showRewardPeriodDropdown;
  }

  selectRewardPeriod(period: string): void {
    this.selectedRewardPeriod = period;
    this.showRewardPeriodDropdown = false;
    // Apply period filter logic here
  }

  clearRewardPeriodSelection() {
    this.selectedRewardPeriod = 'All Time';
    this.showRewardPeriodDropdown = false;
  }

  cancelRewardPeriodSelection() {
    this.showRewardPeriodDropdown = false;
  }

  applyRewardPeriodSelection() {
    this.showRewardPeriodDropdown = false;
    // Apply the selected period filter here
    this.loadRewards();
  }


  // Reward Settings Modal
  showRewardSettingsModal = false;

  onRewardSettings(): void {
    this.showRewardSettingsModal = true;
  }

  onCloseRewardSettingsModal(): void {
    this.showRewardSettingsModal = false;
  }

  onSaveRewardSettings(settings: any): void {
    console.log('Saving reward settings:', settings);
    // TODO: Implement save logic
    this.showRewardSettingsModal = false;
  }

  formatCurrency(amount: number): string {
    return `$${amount.toFixed(2)}`;
  }

  getEmployeeInitialsForReward(employeeName: string): string {
    const names = employeeName.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[1][0]).toUpperCase();
    }
    return employeeName.substring(0, 2).toUpperCase();
  }

  trackByRewardId(index: number, reward: EmployeeReward): string {
    return reward.id;
  }

  isApplyButtonEnabled(): boolean {
    return this.tempSelectedPeriod !== this.selectedPeriod;
  }

  toggleShiftScheduleActionsDropdown(scheduleId: string): void {
    if (this.activeShiftScheduleActionsDropdown === scheduleId) {
      this.activeShiftScheduleActionsDropdown = null;
    } else {
      this.activeShiftScheduleActionsDropdown = scheduleId;
    }
  }

  onEditShiftSchedule(schedule: ShiftSchedule): void {
    this.activeShiftScheduleActionsDropdown = null;
    this.messageService.add({
      severity: 'info',
      summary: 'Coming Soon',
      detail: 'Edit shift schedule functionality will be implemented soon.'
    });
  }

  onDeleteShiftSchedule(schedule: ShiftSchedule): void {
    this.activeShiftScheduleActionsDropdown = null;
    this.messageService.add({
      severity: 'info',
      summary: 'Coming Soon',
      detail: 'Delete shift schedule functionality will be implemented soon.'
    });
  }

  // Break Settings Modal
  showBreakSettingsModal = false;

  onBreakSettings(): void {
    this.showBreakSettingsModal = true;
  }

  onCloseBreakSettingsModal(): void {
    this.showBreakSettingsModal = false;
  }

  onSaveBreakSettings(settings: any): void {
    console.log('Saving break settings:', settings);
    // TODO: Implement save logic
    this.showBreakSettingsModal = false;
  }

  onCreateSchedule(): void {
    this.showScheduleShiftModal = true;
  }

  onCloseScheduleShiftModal(): void {
    this.showScheduleShiftModal = false;
  }

  onSaveScheduleShift(data: ScheduleShiftData): void {
    console.log('Schedule shift data:', data);
    this.showScheduleShiftModal = false;
    this.messageService.add({
      severity: 'success',
      summary: 'Success',
      detail: 'Shift schedule created successfully!'
    });
    // Refresh the shift schedules list
    this.loadShiftSchedules();
  }

  trackByScheduleId(index: number, schedule: ShiftSchedule): string {
    return schedule.schedule_id;
  }

  // Location Filter Methods
  toggleLocationFilter(event: Event): void {
    // Close status filter if it's open
    if (this.isStatusFilterOpen) {
      this.statusFilterPanel.hide();
      this.isStatusFilterOpen = false;
    }
    this.locationFilterPanel.toggle(event);
  }

  applyLocationFilter(): void {
    console.log('Applying location filter:', this.selectedLocationFilters);
    console.log('Location options:', this.locationOptions);
    this.filterEmployees();
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide();
  }

  clearLocationFilter(): void {
    this.selectedLocationFilters = [];
    this.filterEmployees();
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide();
  }

  get hasLocationFilterValues(): boolean {
    return this.selectedLocationFilters.length > 0;
  }

  onLocationFilterChange(value: string, event: any): void {
    const isChecked = event.target.checked;
    if (isChecked) {
      if (!this.selectedLocationFilters.includes(value)) {
        this.selectedLocationFilters.push(value);
      }
    } else {
      this.selectedLocationFilters = this.selectedLocationFilters.filter(item => item !== value);
    }
    console.log('Location filter changed:', this.selectedLocationFilters);
  }

  // Status Filter Methods
  toggleStatusFilter(event: Event): void {
    // Close location filter if it's open
    if (this.isLocationFilterOpen) {
      this.locationFilterPanel.hide();
      this.isLocationFilterOpen = false;
    }
    this.statusFilterPanel.toggle(event);
  }

  applyStatusFilter(): void {
    this.filterEmployees();
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
  }

  clearStatusFilter(): void {
    this.selectedStatusFilters = [];
    this.filterEmployees();
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
  }

  get hasStatusFilterValues(): boolean {
    return this.selectedStatusFilters.length > 0;
  }
}
