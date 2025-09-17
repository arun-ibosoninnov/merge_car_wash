import { Component, inject, signal, computed, OnInit, ViewChild, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { FleetService } from './services/fleet.service';
import { FleetClient, FleetStats, FleetFilter, FleetListRequest } from './models/fleet.model';
import { FleetFilterModalComponent } from './components/fleet-filter-modal/fleet-filter-modal.component';
import { AddFleetModalComponent, AddFleetFormData } from './components/add-fleet-modal/add-fleet-modal.component';
import { SideNavComponent } from '../shared/side-nav/side-nav.component';
import { HeaderComponent } from '../shared/header/header.component';
import { PaginationBarComponent, PaginationData } from '../shared/components/pagination-bar/pagination-bar.component';
import { SuccessModalComponent, SuccessModalData } from '../shared/components/success-modal/success-modal.component';
import { PackageService } from '../services/package.service';
import { Package } from '../shared/types';
import { InvoiceModalComponent, InvoiceModalData } from './components/invoice-modal/invoice-modal.component';
import { ServiceHistoryModalComponent, ServiceHistoryModalData } from './components/service-history-modal/service-history-modal.component';
import { LicensePlatesModalComponent } from './components/license-plates-modal/license-plates-modal.component';
import { AddLicensePlatesModalComponent, LicensePlateImportResponse } from './components/add-license-plates-modal/add-license-plates-modal.component';

@Component({
  selector: 'app-fleet',
  standalone: true,
  imports: [CommonModule, FormsModule, FleetFilterModalComponent, AddFleetModalComponent, SideNavComponent, HeaderComponent, PaginationBarComponent, SuccessModalComponent, InvoiceModalComponent, ServiceHistoryModalComponent, LicensePlatesModalComponent, AddLicensePlatesModalComponent],
  templateUrl: './fleet.component.html',
  styleUrls: ['./fleet.component.scss']
})
export class FleetComponent implements OnInit {
  private readonly fleetService = inject(FleetService);
  private readonly packageService = inject(PackageService);

  @ViewChild('tableScrollWrapper', { static: false }) tableScrollWrapper!: ElementRef;

  // Horizontal scrolling properties
  private isDragging = false;
  private startX = 0;
  private scrollLeft = 0;

  // Signals
  readonly fleetClients = signal<FleetClient[]>([]);
  readonly fleetStats = signal<FleetStats>({
    totalFleets: 0,
    totalVehicles: 0,
    activeContracts: 0,
    monthlyRevenue: 0
  });
  readonly searchTerm = signal<string>('');
  readonly currentFilter = signal<FleetFilter>({});
  readonly showFilterModal = signal<boolean>(false);
  readonly showAddFleetModal = signal<boolean>(false);
  readonly showSuccessModal = signal<boolean>(false);
  readonly error = signal<string | null>(null);
  
  // Transition states for smooth modal flow
  readonly isTransitioning = signal<boolean>(false);
  
  // Search debouncing
  private searchSubject = new Subject<string>();
  
  // Success modal data
  readonly successModalData = signal<SuccessModalData>({
    title: 'New Fleet Created!',
    description: 'A new fleet has been created and added to your dashboard. You can make changes later if needed.',
    buttonText: 'Okay'
  });
  
  // Invoice modal data
  readonly showInvoiceModal = signal<boolean>(false);
  readonly invoiceModalData = signal<InvoiceModalData | null>(null);
  
  // Service history modal data
  readonly showServiceHistoryModal = signal<boolean>(false);
  readonly serviceHistoryModalData = signal<ServiceHistoryModalData | null>(null);
  
  // License plates modal data
  readonly showLicensePlatesModal = signal<boolean>(false);
  readonly selectedFleetId = signal<string>('');
  readonly selectedFleetName = signal<string>('');
  
  // Add license plates modal data
  readonly showAddLicensePlatesModal = signal<boolean>(false);
  
  // CSV preview modal data
  readonly csvPreviewData = signal<{fleetName: string, licensePlates: string[]} | null>(null);
  
  // License plates modal mode
  readonly licensePlatesModalMode = signal<'preview' | 'view' | 'edit'>('view');
  
  // Package data
  readonly packages = signal<Package[]>([]);
  
  // Pagination
  readonly currentPage = signal<number>(1);
  readonly itemsPerPage = signal<number>(10);
  readonly totalPages = signal<number>(1);
  readonly totalItems = signal<number>(0);

  // Computed values
  readonly filteredClients = computed(() => this.fleetClients());

  readonly totalClients = computed(() => this.filteredClients().length);
  readonly fleetStatsWithIcons = computed(() => this.fleetService.getFleetStatsWithIcons());

  ngOnInit(): void {
    this.loadFleetData();
    this.loadPackages();
    this.setupSearchDebouncing();
  }

  private setupSearchDebouncing(): void {
    this.searchSubject.pipe(
      debounceTime(300), // Wait 300ms after user stops typing
      distinctUntilChanged() // Only emit if the value has changed
    ).subscribe(searchTerm => {
      this.performSearch(searchTerm);
    });
  }

  private loadPackages(): void {
    this.packageService.getCarWashPackages().subscribe({
      next: (response) => {
        if (response.status && response.data) {
          this.packages.set(response.data);
        }
      },
      error: (error) => {
        console.error('Error loading packages:', error);
      }
    });
  }

  private loadFleetData(): void {
    this.error.set(null);

    const filter = this.currentFilter();
    const request: FleetListRequest = {
      page: this.currentPage(),
      limit: this.itemsPerPage(),
      search: this.searchTerm() || undefined,
      frequency: filter.frequencies && filter.frequencies.length > 0 ? filter.frequencies.join(',') : undefined,
      duration: filter.durations && filter.durations.length > 0 ? filter.durations.join(',') : undefined,
      vehicle_type: filter.vehicleTypes && filter.vehicleTypes.length > 0 ? filter.vehicleTypes.join(',') : undefined
    };

    this.fleetService.loadFleets(request).subscribe({
      next: (response) => {
        this.fleetClients.set(response.fleets);
        this.fleetStats.set(this.fleetService.getFleetStats());
        this.totalItems.set(response.pagination.total);
        this.totalPages.set(Math.ceil(response.pagination.total / response.pagination.limit));
      },
      error: (error) => {
        console.error('Error loading fleet data:', error);
        this.error.set(error.message || 'Failed to load fleet data');
      }
    });
  }

  onSearchChange(searchTerm: string): void {
    this.searchTerm.set(searchTerm);
    this.searchSubject.next(searchTerm);
  }

  private performSearch(searchTerm: string): void {
    this.currentFilter.update(filter => ({ ...filter, searchTerm }));
    this.currentPage.set(1); // Reset to first page when searching
    this.loadFleetData(); // Reload data with search term
  }

  onFilterChange(filter: FleetFilter): void {
    this.currentFilter.set(filter);
    this.showFilterModal.set(false);
    this.currentPage.set(1); // Reset to first page when filtering
    this.loadFleetData(); // Reload data with filters
  }

  onShowFilterModal(): void {
    this.showFilterModal.set(true);
  }

  onCloseFilterModal(): void {
    this.showFilterModal.set(false);
  }

  onAddFleet(): void {
    this.showAddFleetModal.set(true);
  }

  onCloseAddFleetModal(): void {
    this.showAddFleetModal.set(false);
  }

  onCloseLicensePlatesModal(): void {
    this.showLicensePlatesModal.set(false);
    this.selectedFleetId.set('');
    this.selectedFleetName.set('');
  }

  onCloseAddLicensePlatesModal(): void {
    this.showAddLicensePlatesModal.set(false);
    this.selectedFleetId.set('');
    this.selectedFleetName.set('');
  }

  onLicensePlatesImported(response: LicensePlateImportResponse): void {
    console.log('License plates imported:', response);
    // Reload fleet data to update the license plate status
    this.loadFleetData();
    
    // Show success message
    this.successModalData.set({
      title: 'License Plates Imported!',
      description: `Successfully imported ${response.data.insertedPlates.length} license plates. ${response.data.skipped.length} plates were skipped as they already exist.`,
      buttonText: 'Okay'
    });
    this.showSuccessModal.set(true);
  }

  onViewFile(data: {fleetName: string, licensePlates: string[]}): void {
    this.csvPreviewData.set(data);
    this.licensePlatesModalMode.set('preview'); // Set to preview mode for CSV data
    this.showLicensePlatesModal.set(true);
  }

  onCloseCsvPreview(): void {
    this.csvPreviewData.set(null);
    this.licensePlatesModalMode.set('view'); // Reset to view mode
    this.showLicensePlatesModal.set(false);
  }

  onImportLicensePlatesFromModal(): void {
    // Close the license plates modal and open the add license plates modal
    this.showLicensePlatesModal.set(false);
    this.showAddLicensePlatesModal.set(true);
  }

  onEditLicensePlate(event: {id: string, newValue: string}): void {
    console.log('Edit license plate:', event);
    // License plate updated successfully - no need for success modal
    // The license plates modal already handles the UI feedback with loader and returns to view mode
  }

  onDeleteLicensePlate(plateId: string): void {
    console.log('Delete license plate:', plateId);
    // License plate deleted successfully - no need for success modal
    // The license plates modal already handles the UI feedback and updates the list
    // Reload fleet data to update the license plate count
    this.loadFleetData();
  }

  onSaveFleet(formData: AddFleetFormData): void {
    console.log('Saving fleet:', formData);
    
    // Find the selected package to get its ID
    const selectedPackage = this.packages().find((pkg: Package) => pkg.package_name === formData.package);
    if (!selectedPackage) {
      console.error('Selected package not found');
      return;
    }

    // Start transition process
    this.isTransitioning.set(true);

    // Convert duration string to API format (e.g., "6 months" -> "6 months")
    const durationString = formData.duration;

    // Convert frequency to lowercase for API
    const frequencyString = formData.frequency.toLowerCase();

    // Convert vehicle type to lowercase for API
    const vehicleTypeString = formData.vehicleType.toLowerCase();

    const fleetData = {
      name: formData.client,
      duration: durationString,
      frequency: frequencyString,
      location_id: formData.locationId,
      vehicle_count: formData.vehicleCount || 0,
      committed_washes: formData.committedWashesPerMonth || 0,
      avg_washes: formData.avgWashesPerMonth || 0,
      package_id: selectedPackage.id,
      vehicle_type: vehicleTypeString,
      price: formData.pricePerVehicle || 0
    };

    console.log('Creating fleet with data:', fleetData);

    this.fleetService.createFleet(fleetData).subscribe({
      next: (response: any) => {
        console.log('Fleet creation response:', response);
        if (response.status) {
          console.log('Fleet created successfully, transitioning to success modal');
          
          // Close add fleet modal with animation
          this.showAddFleetModal.set(false);
          
          // Reload fleet data to include the newly created fleet
          this.loadFleetData();
          
          // Wait for modal close animation, then show success modal
          setTimeout(() => {
            // Set the success modal data for fleet creation
            this.successModalData.set({
              title: 'New Fleet Created!',
              description: 'A new fleet has been created and added to your dashboard. You can make changes later if needed.',
              buttonText: 'Okay'
            });
            this.showSuccessModal.set(true);
            this.isTransitioning.set(false);
            console.log('Success modal visibility set to:', this.showSuccessModal());
          }, 300); // Match the modal close animation duration
        } else {
          console.error('Failed to create fleet:', response);
          this.isTransitioning.set(false);
        }
      },
      error: (error: any) => {
        console.error('Error creating fleet:', error);
        this.isTransitioning.set(false);
      }
    });
  }

  onSuccessModalClose(): void {
    this.showSuccessModal.set(false);
    // Reset success modal data to default fleet creation message
    this.successModalData.set({
      title: 'New Fleet Created!',
      description: 'A new fleet has been created and added to your dashboard. You can make changes later if needed.',
      buttonText: 'Okay'
    });
  }


  onManageLicensePlates(clientId: string): void {
    const client = this.fleetClients().find(c => c.id === clientId);
    if (client) {
      this.selectedFleetId.set(clientId);
      this.selectedFleetName.set(client.clientName);
      
      if (client.isLicensePlateAdded) {
        // Show existing license plates in view mode
        this.licensePlatesModalMode.set('view');
        this.showLicensePlatesModal.set(true);
      } else {
        this.showAddLicensePlatesModal.set(true);
      }
    }
  }

  onInvoiceClick(client: FleetClient): void {
    // Prepare invoice data
    const invoiceData: InvoiceModalData = {
      fleetName: client.clientName,
      totalVehicles: parseInt(client.vehicles.replace(/\D/g, '')) || 0,
      pricePerVehicle: client.pricePerVehicle,
      subtotal: 0,
      tax: 0,
      grandTotal: 0
    };
    
    this.showInvoiceModal.set(true);
    this.invoiceModalData.set(invoiceData);
  }

  onInvoiceGenerate(): void {
    // Handle invoice generation
    console.log('Generating invoice for:', this.invoiceModalData());
    this.showInvoiceModal.set(false);
    // TODO: Implement invoice generation logic
  }

  onInvoiceClose(): void {
    this.showInvoiceModal.set(false);
  }

  onViewServiceHistory(client: FleetClient): void {
    // Prepare service history data
    const serviceHistoryData: ServiceHistoryModalData = {
      fleetName: client.clientName,
      history: [
        {
          date: '2025-05-10',
          service: 'Premium Clean',
          notes: 'All vehicles serviced'
        },
        {
          date: '2025-05-9',
          service: 'Premium Clean',
          notes: '3 vehicles missed due to event'
        },
        {
          date: '2025-05-8',
          service: 'Premium Clean',
          notes: '-'
        }
      ]
    };
    
    this.showServiceHistoryModal.set(true);
    this.serviceHistoryModalData.set(serviceHistoryData);
  }

  onServiceHistoryClose(): void {
    this.showServiceHistoryModal.set(false);
  }

  trackByClientId(index: number, client: FleetClient): string {
    return client.id;
  }

  // Pagination methods
  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadFleetData();
  }

  onItemsPerPageChange(itemsPerPage: number): void {
    this.itemsPerPage.set(itemsPerPage);
    this.currentPage.set(1);
    this.loadFleetData();
  }

  get paginationData(): PaginationData {
    return {
      currentPage: this.currentPage(),
      totalPages: this.totalPages(),
      totalItems: this.totalItems(),
      itemsPerPage: this.itemsPerPage()
    };
  }

  // Horizontal scrolling methods
  @HostListener('mousedown', ['$event'])
  onMouseDown(event: MouseEvent): void {
    if (this.tableScrollWrapper && this.tableScrollWrapper.nativeElement.contains(event.target)) {
      this.isDragging = true;
      this.startX = event.pageX - this.tableScrollWrapper.nativeElement.offsetLeft;
      this.scrollLeft = this.tableScrollWrapper.nativeElement.scrollLeft;
      this.tableScrollWrapper.nativeElement.classList.add('dragging');
    }
  }

  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (!this.isDragging) return;
    
    event.preventDefault();
    const x = event.pageX - this.tableScrollWrapper.nativeElement.offsetLeft;
    const walk = (x - this.startX) * 2;
    this.tableScrollWrapper.nativeElement.scrollLeft = this.scrollLeft - walk;
  }

  @HostListener('mouseup')
  onMouseUp(): void {
    this.isDragging = false;
    if (this.tableScrollWrapper) {
      this.tableScrollWrapper.nativeElement.classList.remove('dragging');
    }
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.isDragging = false;
    if (this.tableScrollWrapper) {
      this.tableScrollWrapper.nativeElement.classList.remove('dragging');
    }
  }
}
