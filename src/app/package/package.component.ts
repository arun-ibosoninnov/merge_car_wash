import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { PackageCardsComponent } from '../components/package-cards/package-cards.component';
import { PackageFiltersComponent } from '../components/package-filters/package-filters.component';
import { PackageTableComponent } from '../components/package-table/package-table.component';
import { AddPackageModalComponent } from '../components/add-package-modal/add-package-modal.component';
import { CommonModule } from '@angular/common';
import { PackageGridComponent } from '../components/package-grid/package-grid.component';
import { PackageService } from '../services/package.service';
import { AuthService } from '../services/auth.service';
import { DeletePackageModalComponent } from '../components/delete-package-modal/delete-package-modal.component';
import { EmptyPackageComponent } from '../components/empty-package/empty-package.component';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { MessageService } from 'primeng/api';
import { LoggerService } from '../services/logger.service';
import { Package, FilterOptions, SortOption, FilterParams } from '../shared/types';

@Component({
  selector: 'app-package',
  standalone: true,
  imports: [
    CommonModule,
    SideNavComponent,
    HeaderComponent,
    PackageCardsComponent,
    PackageFiltersComponent,
    PackageTableComponent,
    AddPackageModalComponent,
    PackageGridComponent,
    DeletePackageModalComponent,
    EmptyPackageComponent
  ],
  templateUrl: './package.component.html',
  styleUrls: ['./package.component.scss'],
})
export class PackageComponent implements OnInit, OnDestroy {
  @ViewChild(PackageTableComponent) packageTableComponent!: PackageTableComponent;
  
  showModal = false;
  showDeleteModal = false;
  currentView: string = 'list';
  allPackages: Package[] = []; // Store packages from API (filtered or unfiltered)
  packages: Package[] = []; // Filtered packages to display  
  selectedPackage: Package | null = null;
  packageToDelete: Package | null = null;
  private destroy$ = new Subject<void>();
  private currentSearchTerm: string = '';
  private currentFilters: FilterOptions | null = null;
  private hasLoadedInitialPackages: boolean = false; // Track if we've loaded packages before
  private originalPackageCount: number = 0; // Track original unfiltered package count

  constructor(
    public packageService: PackageService,
    private authService: AuthService,
    private messageService: MessageService,
    private logger: LoggerService
  ) {}

  // Getter for total packages count - use filtered packages
  get totalPackagesCount(): string {
    return this.packages.length.toString();
  }

  // Getter for active packages count - use filtered packages
  get activePackagesCount(): string {
    return this.packages.filter(pkg => pkg.package_status === true).length.toString();
  }

  // Getter for inactive packages count - use filtered packages
  get inactivePackagesCount(): string {
    return this.packages.filter(pkg => pkg.package_status === false).length.toString();
  }

  // Check if any filters or search are currently active
  get hasActiveFiltersOrSearch(): boolean {
    return !!(this.currentSearchTerm || this.currentFilters);
  }

  // Get empty state configuration based on whether filters are active
  get emptyStateConfig() {
    const config = (() => {
      // If no packages exist at all (original count is 0), show add button
      if (this.originalPackageCount === 0 && this.hasLoadedInitialPackages) {
        return {
          title: 'No packages added!',
          description: 'Create wash packages to offer services your customers can choose from.',
          showAddButton: true
        };
      }
      // If packages exist originally but current view is empty (due to filters/search), don't show add button
      else if (this.originalPackageCount > 0 && this.packages.length === 0) {
        return {
          title: 'No result found',
          description: 'Try adjusting your search terms or filters to find what you\'re looking for.',
          showAddButton: false
        };
      }
      // Default case - loading state or edge case
      else if (!this.hasLoadedInitialPackages && this.allPackages.length === 0) {
        return {
          title: 'No packages added!',
          description: 'Create wash packages to offer services your customers can choose from.',
          showAddButton: true
        };
      }
      // Fallback case
      else {
        return {
          title: 'No packages found',
          description: '',
          showAddButton: false
        };
      }
    })();

    this.logger.debug('Empty state config', {
      originalPackageCount: this.originalPackageCount,
      packagesLength: this.packages.length,
      hasLoadedInitialPackages: this.hasLoadedInitialPackages,
      hasActiveFiltersOrSearch: this.hasActiveFiltersOrSearch,
      config
    }, 'PackageComponent');

    return config;
  }

  ngOnInit(): void {
    this.packageService.loadPackages();
    this.packageService.packages$
      .pipe(takeUntil(this.destroy$))
      .subscribe((packages: Package[]) => {
        this.logger.debug('Packages loaded from API', { count: packages.length }, 'PackageComponent');
        this.allPackages = [...packages];
        
        // Track original package count on first load or when no filters are active
        if (!this.currentFilters) {
          this.originalPackageCount = packages.length;
          this.hasLoadedInitialPackages = true;
        }
        
        this.applyClientSideFilters(); // Apply current filters
      });
    this.authService.validateToken().subscribe({
      next: () => {
        // AuthService handles redirection on token validation failure
      },
      error: () => {
        // AuthService handles redirection on token validation failure
      },
    });
  }

  openModal(pkg: any = null) {
    this.selectedPackage = pkg;
    this.showModal = true;
  }

  closeModal() {
    this.showModal = false;
    this.selectedPackage = null;
    // Reload packages with current filters if they exist
    if (this.currentFilters) {
      const apiParams = this.buildFilterParams(this.currentFilters);
      this.packageService.loadPackages(apiParams);
    } else {
      this.packageService.loadPackages();
    }
  }

  openDeleteModal(pkg: any) {
    this.packageToDelete = pkg;
    this.showDeleteModal = true;
  }

  closeDeleteModal() {
    this.showDeleteModal = false;
    this.packageToDelete = null;
  }

  deletePackage(pkg: any) {
    this.packageService.deletePackage(pkg.id).subscribe({
      next: () => {
        this.messageService.add({ 
          severity: 'success', 
          summary: 'Package deleted!', 
          detail: '"' + pkg.package_name + '" package has been deleted successfully.' 
        });
        this.closeDeleteModal();
        this.packageService.removePackageFromList(pkg.id);
      },
      error: () => {
        // Error handling is already done in the service
        this.closeDeleteModal();
      }
    });
  }

  duplicatePackage(pkg: any) {
    // Create a copy of the package with a new name and without ID
    const duplicatedPackage = {
      ...pkg,
      id: undefined, // Remove ID so it creates a new package
      package_name: `${pkg.package_name} (Copy)`, // Add "Copy" to the name
      created_at: undefined,
      updated_at: undefined,
      isDuplicate: true // Flag to indicate this is a duplication
    };
    this.openModal(duplicatedPackage);
  }

  onViewChanged(view: string) {
    this.currentView = view;
  }

  onSearchChanged(searchTerm: string) {
    this.logger.debug('Search term changed', { searchTerm }, 'PackageComponent');
    this.currentSearchTerm = searchTerm;
    this.applyClientSideFilters();
  }

  onFiltersApplied(filters: FilterOptions) {
    this.logger.debug('Filters applied', filters, 'PackageComponent');
    this.currentFilters = filters;
    
    // Use API-based filtering instead of client-side filtering
    // Build API parameters using the same logic as filter modal component
    const apiParams = this.buildFilterParams(filters);
    this.logger.debug('Loading packages with API filters', apiParams, 'PackageComponent');
    this.packageService.loadPackages(apiParams);
  }

  onFiltersCleared() {
    this.logger.debug('Filters cleared', {}, 'PackageComponent');
    this.currentFilters = null;
    
    // Load all packages when filters are cleared - this will refresh the original count
    this.packageService.loadPackages();
  }

  private applyClientSideFilters() {
    let filteredPackages = [...this.allPackages];

    // Apply search filter (always client-side)
    if (this.currentSearchTerm) {
      const searchLower = this.currentSearchTerm.toLowerCase();
      filteredPackages = filteredPackages.filter(pkg => 
        pkg.package_name?.toLowerCase().includes(searchLower) ||
        pkg.features?.some((feature: string) => feature.toLowerCase().includes(searchLower)) ||
        pkg.wash_types?.some((type: string) => type.toLowerCase().includes(searchLower)) ||
        pkg.locations_str?.toLowerCase().includes(searchLower)
      );
    }

    // Apply other filters client-side only if no API filters are active
    // (When API filters are applied, the packages from API are already filtered)
    if (this.currentFilters && !this.hasApiFilters(this.currentFilters)) {
      filteredPackages = this.applyFilters(filteredPackages, this.currentFilters);
    }

    this.packages = filteredPackages;
    this.logger.debug('Filtered packages', { 
      filteredCount: this.packages.length, 
      // totalCount: this.allPackages.length,
      hasApiFilters: this.currentFilters ? this.hasApiFilters(this.currentFilters) : false,
      searchActive: !!this.currentSearchTerm
    }, 'PackageComponent');
  }

  private applyFilters(packages: Package[], filters: FilterOptions): Package[] {
    let filtered = [...packages];

    // Apply status filter
    if (filters.statuses.length > 0) {
      filtered = filtered.filter(pkg => {
        if (filters.statuses.includes('active') && filters.statuses.includes('inactive')) {
          return true; // Show both
        } else if (filters.statuses.includes('active')) {
          return pkg.package_status === true;
        } else if (filters.statuses.includes('inactive')) {
          return pkg.package_status === false;
        }
        return true;
      });
    }

    // Apply wash type filter
    if (filters.carWashTypes.length > 0) {
      filtered = filtered.filter(pkg => {
        return filters.carWashTypes.some(filterType => {
          const apiType = filterType === 'single-wash' ? 'single_wash' : 'monthly_membership';
          return pkg.wash_types?.includes(apiType);
        });
      });
    }

    // Apply location filter
    if (filters.locations.length > 0) {
      filtered = filtered.filter(pkg => {
        return pkg.locations?.some(location => 
          filters.locations.includes(location.id.toString())
        );
      });
    }

    return filtered;
  }

  buildFilterParams(filters: FilterOptions): any {
    const params: any = {};
    
    // Handle status filter - same as package table component
    if (filters.statuses.includes('active')) {
      params.package_status = 'true';
    } else if (filters.statuses.includes('inactive')) {
      params.package_status = 'false';
    }
    
    // Handle wash types - convert to underscore format for API
    if (filters.carWashTypes.length > 0) {
      const washTypes = filters.carWashTypes.map(type => 
        type === 'single-wash' 
          ? 'single_wash' 
          : (type === 'monthly-membership' 
              ? 'monthly_membership' 
              : (type === 'detailing' 
                  ? 'detailing' 
                  : type))
      );
      params.wash_types = washTypes.join(',');
    }
    
    // Handle locations
    if (filters.locations.length > 0) {
      params.locations = filters.locations.join(',');
    }
    
    // Note: sort_by is handled separately by triggering table column sorting
    
    return params;
  }

  private hasApiFilters(filters: FilterOptions): boolean {
    return filters.carWashTypes.length > 0 || 
           filters.statuses.length > 0 || 
           filters.locations.length > 0;
  }

  onTableSorted(sortOption: SortOption) {
    this.logger.debug('Table sort triggered', sortOption, 'PackageComponent');
    // Trigger the table component's sorting programmatically
    if (this.packageTableComponent && this.currentView === 'list') {
      // Use PrimeNG table's direct sorting approach
      const table = this.packageTableComponent.dt;
      if (table) {
        table.sortField = sortOption.field;
        table.sortOrder = sortOption.order === 'asc' ? 1 : -1;
        table.sortSingle();
        
        // Update the component's tracking variables for icon display
        this.packageTableComponent.currentSortField = sortOption.field;
        this.packageTableComponent.currentSortOrder = sortOption.order;
      }
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
