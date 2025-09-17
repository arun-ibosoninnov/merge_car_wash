import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { PackageCardComponent } from './components/package-card/package-card.component';
import { SalesFilterModalComponent, SalesFilterOptions } from './components/sales-filter-modal/sales-filter-modal.component';
import { AddOrderModalComponent } from '../components/add-order-modal/add-order-modal.component';
import { PackageService } from '../services/package.service';
import { EmployeeService } from '../services/employee.service';
import { AuthService } from '../services/auth.service';
import { Subject } from 'rxjs';
import { takeUntil, switchMap, catchError, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { of } from 'rxjs';
import { Package } from '../shared/types';

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SideNavComponent,
    HeaderComponent,
    PackageCardComponent,
    SalesFilterModalComponent,
    AddOrderModalComponent
  ],
  templateUrl: './sales.component.html',
  styleUrls: ['./sales.component.scss']
})
export class SalesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();
  
  packages: Package[] = [];
  filteredPackages: Package[] = [];
  loading = true;
  searchText: string = '';
  
  // Filter state
  isFilterModalVisible: boolean = false;
  currentFilters: SalesFilterOptions = {
    carWashTypes: [],
    statuses: [],
    locations: [],
    sortBy: ''
  };
  
  // Sales statistics
  salesStats: Array<{
    title: string;
    value: string;
    icon: string;
    color: string;
  }> = [];

  // Add Order Modal state
  showAddOrderModal: boolean = false;
  selectedPackageForOrder: Package | null = null;

  constructor(
    private packageService: PackageService,
    private employeeService: EmployeeService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadPackages();
    this.initializeSalesStats();
    this.setupSearchDebouncing();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadPackages(): void {
    this.loading = true;
    
    // Get the current user from the signal
    const currentUser = this.authService.user();
    
    if (!currentUser) {
      console.error('No user found');
      this.loading = false;
      return;
    }

    // For now, we'll use a hardcoded employee ID since we need to get it from the user profile
    // In a real implementation, you would get this from the user's profile or token
    const employeeId = 'fbc42b56-0b5e-4173-9442-bfeef9cb4a46'; // This should come from user profile
    
    this.employeeService.getEmployeeById(employeeId)
      .pipe(
        switchMap((employeeResponse: any) => {
          if (!employeeResponse.status || !employeeResponse.data?.location_id) {
            throw new Error('Employee location not found');
          }
          const locationId = employeeResponse.data.location_id;
          return this.packageService.getPackagesByLocation(locationId);
        }),
        catchError(error => {
          console.error('Error loading packages:', error);
          this.loading = false;
          return of([]);
        }),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (packages) => {
          console.log('Sales component received packages:', packages);
          this.packages = packages;
          this.filteredPackages = packages;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading packages:', error);
          this.loading = false;
        }
      });
  }


  /**
   * Initialize sales statistics with mock data
   * TODO: Replace with real API data when available
   */
  private initializeSalesStats(): void {
    this.salesStats = [
      {
        title: "Today's Revenue",
        value: "$850",
        icon: "/assets/images/doc.png",
        color: "blue"
      },
      {
        title: "Sold Today",
        value: "7",
        icon: "/assets/images/doc.png", 
        color: "purple"
      },
      {
        title: "Sold All Time",
        value: "79",
        icon: "/assets/images/doc.png",
        color: "green"
      }
    ];
  }

  /**
   * Handle package selection - opens the add order modal
   * @param packageData - Selected package data
   */
  onSelectPackage(packageData: Package): void {
    console.log('Package selected:', packageData);
    this.selectedPackageForOrder = packageData;
    this.showAddOrderModal = true;
  }

  /**
   * TrackBy function for package list optimization
   * @param index - Item index
   * @param packageData - Package data
   * @returns Unique identifier for tracking
   */
  trackByPackageId(index: number, packageData: Package): string | number {
    return packageData.id || index;
  }

  // Search functionality
  private setupSearchDebouncing(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.performSearch(searchTerm);
    });
  }

  onSearchInput(event: any): void {
    const searchTerm = event.target.value.trim();
    this.searchText = searchTerm;
    this.searchSubject.next(searchTerm);
  }

  clearSearch(): void {
    this.searchText = '';
    this.searchSubject.next('');
  }

  private performSearch(searchTerm: string): void {
    if (!searchTerm) {
      this.filteredPackages = [...this.packages];
      return;
    }

    this.filteredPackages = this.packages.filter(pkg => 
      pkg.package_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.features?.join(' ').toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.wash_types?.join(' ').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }

  // Filter functionality
  showFilterModal(): void {
    this.isFilterModalVisible = true;
  }

  closeFilterModal(): void {
    this.isFilterModalVisible = false;
  }

  onFiltersApplied(filters: SalesFilterOptions): void {
    this.currentFilters = { ...filters };
    this.applyFilters();
    this.closeFilterModal();
  }

  onFiltersCleared(): void {
    this.currentFilters = {
      carWashTypes: [],
      statuses: [],
      locations: [],
      sortBy: ''
    };
    this.filteredPackages = [...this.packages];
    this.closeFilterModal();
  }

  private applyFilters(): void {
    let filtered = [...this.packages];

    // Apply search filter
    if (this.searchText) {
      filtered = filtered.filter(pkg => 
        pkg.package_name?.toLowerCase().includes(this.searchText.toLowerCase()) ||
        pkg.features?.join(' ').toLowerCase().includes(this.searchText.toLowerCase()) ||
        pkg.wash_types?.join(' ').toLowerCase().includes(this.searchText.toLowerCase())
      );
    }

    // Apply other filters
    if (this.currentFilters.carWashTypes?.length > 0) {
      filtered = filtered.filter(pkg => 
        pkg.wash_types?.some(washType => this.currentFilters.carWashTypes.includes(washType))
      );
    }

    if (this.currentFilters.statuses?.length > 0) {
      filtered = filtered.filter(pkg => 
        this.currentFilters.statuses.includes(pkg.status ? 'active' : 'inactive')
      );
    }

    // Apply sorting
    if (this.currentFilters.sortBy) {
      filtered = this.sortPackages(filtered, this.currentFilters.sortBy);
    }

    this.filteredPackages = filtered;
  }

  private sortPackages(packages: Package[], sortBy: string): Package[] {
    const sorted = [...packages];
    
    switch (sortBy) {
      case 'list-price-high-low':
        return sorted.sort((a, b) => parseFloat(b.single_list_price || '0') - parseFloat(a.single_list_price || '0'));
      case 'list-price-low-high':
        return sorted.sort((a, b) => parseFloat(a.single_list_price || '0') - parseFloat(b.single_list_price || '0'));
      case 'strikeoff-price-high-low':
        return sorted.sort((a, b) => parseFloat(b.single_strikeoff_price || '0') - parseFloat(a.single_strikeoff_price || '0'));
      case 'strikeoff-price-low-high':
        return sorted.sort((a, b) => parseFloat(a.single_strikeoff_price || '0') - parseFloat(b.single_strikeoff_price || '0'));
      case 'family-plan-high-low':
        return sorted.sort((a, b) => parseFloat(b.monthly_list_price || '0') - parseFloat(a.monthly_list_price || '0'));
      case 'family-plan-low-high':
        return sorted.sort((a, b) => parseFloat(a.monthly_list_price || '0') - parseFloat(b.monthly_list_price || '0'));
      case 'recently-updated':
        return sorted.sort((a, b) => new Date(b.updated_at || '').getTime() - new Date(a.updated_at || '').getTime());
      case 'earliest-updated':
        return sorted.sort((a, b) => new Date(a.updated_at || '').getTime() - new Date(b.updated_at || '').getTime());
      default:
        return sorted;
    }
  }

  hasActiveFilters(): boolean {
    return (
      this.currentFilters.carWashTypes?.length > 0 ||
      this.currentFilters.statuses?.length > 0 ||
      this.currentFilters.locations?.length > 0 ||
      !!this.currentFilters.sortBy
    );
  }

  getActiveFilterCount(): number {
    let count = 0;
    if (this.currentFilters.carWashTypes?.length > 0) count++;
    if (this.currentFilters.statuses?.length > 0) count++;
    if (this.currentFilters.locations?.length > 0) count++;
    if (this.currentFilters.sortBy) count++;
    return count;
  }

  onSortTable(sortOption: any): void {
    // Handle table sorting if needed
    console.log('Sort option received:', sortOption);
    this.applyFilters();
  }

  /**
   * Handle add order modal close
   */
  onCloseAddOrder(): void {
    this.showAddOrderModal = false;
    this.selectedPackageForOrder = null;
  }

  /**
   * Handle add order modal continue
   * @param payload - Order creation payload
   */
  onContinueAddOrder(payload: { tierId: string; optionId: string }): void {
    console.log('Order creation payload:', payload);
    // The AddOrderModalComponent handles the full order creation flow
    // This method is called when the modal emits the continue event
    this.showAddOrderModal = false;
    this.selectedPackageForOrder = null;
  }

  /**
   * Distribute packages into columns for masonry layout
   * @returns Array of columns, each containing packages
   */
  getPackagesColumns(): Package[][] {
    const isMobile = window.innerWidth <= 768;
    const isTablet = window.innerWidth > 768 && window.innerWidth <= 1024;
    
    if (isMobile) {
      // On mobile, return single column
      return [this.filteredPackages];
    }
    
    if (isTablet) {
      // On tablet, distribute packages across 2 columns for better UX
      const columns: Package[][] = [[], []];
      
      this.filteredPackages.forEach((pkg, index) => {
        const columnIndex = index % 2;
        columns[columnIndex].push(pkg);
      });
      
      return columns;
    }
    
    // For desktop, distribute packages across 3 columns
    // This creates a more balanced distribution
    const columns: Package[][] = [[], [], []];
    
    this.filteredPackages.forEach((pkg, index) => {
      const columnIndex = index % 3;
      columns[columnIndex].push(pkg);
    });
    
    return columns;
  }
}
