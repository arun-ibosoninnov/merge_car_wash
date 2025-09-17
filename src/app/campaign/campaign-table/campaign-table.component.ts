import { Component, Input, OnInit, ViewChild, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Table, TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { OverlayPanel, OverlayPanelModule } from 'primeng/overlaypanel';
import { CheckboxModule } from 'primeng/checkbox';
import { PaginatorModule } from 'primeng/paginator';
import { DropdownModule } from 'primeng/dropdown';
import { ProfileService } from '../../services/profile.service';
import { DuplicateCampaignModalComponent } from '../duplicate-campaign-modal/duplicate-campaign-modal.component';
import { ArchiveCampaignModalComponent } from '../archive-campaign-modal/archive-campaign-modal.component';
import { PauseCampaignModalComponent } from '../pause-campaign-modal/pause-campaign-modal.component';
import { ViewCampaignModalComponent } from '../view-campaign-modal/view-campaign-modal.component';

interface Campaign {
  id: string;
  campaign_name: string;
  status: string;
  location: string;
  location_list?: string[];
  user_segment: string;
  promo_code: string;
  start_date: string;
  platforms: string[];
  performance: {
    impressions: string;
    clicks: string;
    conversions: string;
    revenue: string;
  };
  goals: {
    car_wash_booked: string;
    subscription_purchased: string;
    offer_used: string;
    more_goals: string;
  };
  created_at: string;
  updated_at: string;
}

@Component({
  selector: 'app-campaign-table',
  standalone: true,
  imports: [CommonModule, TableModule, FormsModule, ButtonModule, InputTextModule, TooltipModule, OverlayPanelModule, CheckboxModule, PaginatorModule, DropdownModule, DuplicateCampaignModalComponent, ArchiveCampaignModalComponent, PauseCampaignModalComponent, ViewCampaignModalComponent],
  templateUrl: './campaign-table.component.html',
  styleUrls: ['./campaign-table.component.scss']
})
export class CampaignTableComponent implements OnInit {
  @ViewChild('dt') dt!: Table;
  @ViewChild('typeFilterPanel') typeFilterPanel!: OverlayPanel;
  @ViewChild('statusFilterPanel') statusFilterPanel!: OverlayPanel;
  @ViewChild('locationFilterPanel') locationFilterPanel!: OverlayPanel;
  @ViewChild('actionMenuPanel') actionMenuPanel!: OverlayPanel;

  @Output() edit = new EventEmitter<any>();
  @Output() delete = new EventEmitter<any>();
  @Output() duplicate = new EventEmitter<any>();

  @Input() campaigns: Campaign[] = [];
  @Input() loading: boolean = false;

  // Number of rows shown in table (and skeleton)
  rows = 10;
  // Skeleton placeholder rows
  skeletonRows: Array<{ __skeleton: true; id: number }> = Array.from({ length: 10 }, (_, i) => ({ __skeleton: true, id: i }));

  // Pagination properties
  currentPage = 0;
  rowsPerPage = 10;
  totalRecords = 0;
  rowsPerPageOptions = [
    { label: '10', value: 10 },
    { label: '25', value: 25 },
    { label: '50', value: 50 }
  ];

  // Filter options
  typeOptions: any[] = [
    { label: 'Email', value: 'email' },
    { label: 'Text Message', value: 'text-message' },
    { label: 'Facebook', value: 'facebook' },
    { label: 'Google', value: 'google' }
  ];

  statusOptions: any[] = [
    { label: 'Active', value: 'active' },
    { label: 'Scheduled', value: 'scheduled' },
    { label: 'Stopped', value: 'stopped' },
    { label: 'Completed', value: 'completed' },
    { label: 'Draft', value: 'draft' }
  ];

  locationOptions: any[] = [];

  // Filter selections
  selectedTypes: string[] = [];
  selectedStatuses: string[] = [];
  selectedLocations: string[] = [];

  // Filter panel visibility states
  isTypeFilterOpen = false;
  isStatusFilterOpen = false;
  isLocationFilterOpen = false;

  // Custom sort properties
  currentSortField: string = '';
  currentSortOrder: 'asc' | 'desc' | '' = '';

  currentCampaign: any = null;
  showDuplicateModal: boolean = false;
  showArchiveModal: boolean = false;
  showPauseModal: boolean = false;
  showViewModal: boolean = false;

  constructor(
    private profileService: ProfileService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadLocations();
    this.loadMockData();
  }

  loadMockData(): void {
    // Mock campaign data based on the exact Figma design
    const mockCampaigns = [
      {
        id: '1',
        campaign_name: 'Welcome Campaign',
        status: 'active',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: '3 segments',
        promo_code: 'WELCOME20',
        start_date: '30 May, 2025',
        platforms: ['Email', 'Text Message', 'Facebook', 'Google'],
        performance: {
          impressions: '48 Impressions & Opens',
          clicks: '12 Clicks (63%)',
          conversions: '12 Conversions (63%)',
          revenue: '$2500 Revenue'
        },
        goals: {
          car_wash_booked: 'Car Wash Booked: 800 / 1000',
          subscription_purchased: 'Subscription Purchased: 120 / 200',
          offer_used: 'Offer Used: 450 / 500',
          more_goals: '+2 More'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      },
      {
        id: '2',
        campaign_name: 'Spring Initiative',
        status: 'scheduled',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: 'Spring Customers',
        promo_code: 'SPRING25',
        start_date: '30 May, 2025',
        platforms: ['Email', 'Text Message'],
        performance: {
          impressions: '-',
          clicks: '-',
          conversions: '-',
          revenue: '-'
        },
        goals: {
          car_wash_booked: '-',
          subscription_purchased: '-',
          offer_used: '-',
          more_goals: '-'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      },
      {
        id: '3',
        campaign_name: 'End of Season Sale Drive',
        status: 'stopped',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: '3 segments',
        promo_code: 'EOSS40',
        start_date: '30 May, 2025',
        platforms: ['Facebook', 'Google'],
        performance: {
          impressions: '48 Impressions & Opens',
          clicks: '12 Clicks (63%)',
          conversions: '12 Conversions (63%)',
          revenue: '$2500 Revenue'
        },
        goals: {
          car_wash_booked: 'Car Wash Booked: 800 / 1000',
          subscription_purchased: 'Subscription Purchased: 120 / 200',
          offer_used: 'Offer Used: 450 / 500',
          more_goals: '+2 More'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      },
      {
        id: '4',
        campaign_name: 'Champs Campaign',
        status: 'completed',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: 'Loyal Customers',
        promo_code: 'CHAMPS30',
        start_date: '30 May, 2025',
        platforms: ['Email'],
        performance: {
          impressions: '-',
          clicks: '-',
          conversions: '-',
          revenue: '-'
        },
        goals: {
          car_wash_booked: '-',
          subscription_purchased: '-',
          offer_used: '-',
          more_goals: '-'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      },
      {
        id: '5',
        campaign_name: 'Luxury Campaign',
        status: 'draft',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: '2 segments',
        promo_code: 'LUXURY25',
        start_date: '30 May, 2025',
        platforms: ['Text Message'],
        performance: {
          impressions: '48 Impressions & Opens',
          clicks: '12 Clicks (63%)',
          conversions: '12 Conversions (63%)',
          revenue: '$2500 Revenue'
        },
        goals: {
          car_wash_booked: 'Car Wash Booked: 800 / 1000',
          subscription_purchased: 'Subscription Purchased: 120 / 200',
          offer_used: 'Offer Used: 450 / 500',
          more_goals: '+2 More'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      },
      {
        id: '6',
        campaign_name: 'Ultimate Experience',
        status: 'archived',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: '4 segments',
        promo_code: 'ULTIMATE30',
        start_date: '30 May, 2025',
        platforms: ['Facebook', 'Google'],
        performance: {
          impressions: '48 Impressions & Opens',
          clicks: '12 Clicks (63%)',
          conversions: '12 Conversions (63%)',
          revenue: '$2500 Revenue'
        },
        goals: {
          car_wash_booked: 'Car Wash Booked: 800 / 1000',
          subscription_purchased: 'Subscription Purchased: 120 / 200',
          offer_used: 'Offer Used: 450 / 500',
          more_goals: '+2 More'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      },
      {
        id: '7',
        campaign_name: 'Best Clean Promotion',
        status: 'paused',
        location: '6 locations',
        location_list: ['Downtown Branch', 'Mall Location', 'Airport Branch', 'Suburban Center', 'Highway Stop', 'University Area'],
        user_segment: 'Old Users',
        promo_code: 'BEST50',
        start_date: '30 May, 2025',
        platforms: ['Email', 'Text Message'],
        performance: {
          impressions: '48 Impressions & Opens',
          clicks: '12 Clicks (63%)',
          conversions: '12 Conversions (63%)',
          revenue: '$2500 Revenue'
        },
        goals: {
          car_wash_booked: 'Car Wash Booked: 800 / 1000',
          subscription_purchased: 'Subscription Purchased: 120 / 200',
          offer_used: 'Offer Used: 450 / 500',
          more_goals: '+2 More'
        },
        created_at: '2024-08-14',
        updated_at: '2024-08-14'
      }
    ];
    
    this.campaigns = mockCampaigns;
    this.totalRecords = mockCampaigns.length;
  }

  loadLocations(): void {
    this.profileService.locations$.subscribe(locations => {
      this.locationOptions = locations?.map((loc: any) => ({ label: loc.branch, value: loc.id })) || [];
    });
    this.profileService.loadLocations();
  }

  setCurrentCampaign(campaign: any): void {
    this.currentCampaign = campaign;
  }

  onEditCampaign(): void {
    if (this.currentCampaign) {
      this.edit.emit(this.currentCampaign);
    }
  }

  onDuplicateCampaign(): void {
    if (this.currentCampaign) {
      this.showDuplicateModal = true;
    }
  }

  onConfirmDuplicate(campaign: any): void {
    this.duplicate.emit(campaign);
    this.showDuplicateModal = false;
  }

  onCloseDuplicateModal(): void {
    this.showDuplicateModal = false;
  }

  onDeleteCampaign(): void {
    if (this.currentCampaign) {
      this.delete.emit(this.currentCampaign);
    }
  }

  // Action button methods
  onPauseCampaign(campaign: any): void {
    this.setCurrentCampaign(campaign);
    this.showPauseModal = true;
  }

  onConfirmPause(campaign: any): void {
    console.log('Pause campaign:', campaign);
    // TODO: Implement pause campaign functionality
    this.showPauseModal = false;
  }

  onClosePauseModal(): void {
    this.showPauseModal = false;
  }

  onStopCampaign(campaign: any): void {
    console.log('Stop campaign:', campaign);
    // TODO: Implement stop campaign functionality
  }

  onMarkComplete(campaign: any): void {
    console.log('Mark complete campaign:', campaign);
    // TODO: Implement mark complete functionality
  }

  // Action menu methods
  onViewCampaign(): void {
    if (this.currentCampaign) {
      this.showViewModal = true;
    }
  }

  onViewCampaignDetails(campaign: any): void {
    this.setCurrentCampaign(campaign);
    this.showViewModal = true;
  }

  onCloseViewModal(): void {
    this.showViewModal = false;
  }

  onArchiveCampaign(): void {
    if (this.currentCampaign) {
      this.showArchiveModal = true;
    }
  }

  onConfirmArchive(campaign: any): void {
    console.log('Archive campaign:', campaign);
    // TODO: Implement archive campaign functionality
    this.showArchiveModal = false;
  }

  onCloseArchiveModal(): void {
    this.showArchiveModal = false;
  }

  showActionMenu(event: Event, campaign: any): void {
    event.preventDefault();
    event.stopPropagation();
    this.setCurrentCampaign(campaign);
    if (this.actionMenuPanel) {
      this.actionMenuPanel.toggle(event);
    }
  }

  // Filter methods
  toggleTypeFilter(event: Event) {
    this.isTypeFilterOpen = !this.isTypeFilterOpen;
    this.typeFilterPanel.toggle(event);
  }

  applyTypeFilter() {
    this.isTypeFilterOpen = false;
    this.typeFilterPanel.hide();
    // Apply filter logic here
  }

  clearTypeFilter() {
    this.selectedTypes = [];
    this.isTypeFilterOpen = false;
    this.typeFilterPanel.hide();
    // Clear filter logic here
  }

  toggleStatusFilter(event: Event) {
    this.isStatusFilterOpen = !this.isStatusFilterOpen;
    this.statusFilterPanel.toggle(event);
  }

  applyStatusFilter() {
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
    // Apply filter logic here
  }

  clearStatusFilter() {
    this.selectedStatuses = [];
    this.isStatusFilterOpen = false;
    this.statusFilterPanel.hide();
    // Clear filter logic here
  }

  toggleLocationFilter(event: Event) {
    this.isLocationFilterOpen = !this.isLocationFilterOpen;
    this.locationFilterPanel.toggle(event);
  }

  applyLocationFilter() {
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide();
    // Apply filter logic here
  }

  clearLocationFilter() {
    this.selectedLocations = [];
    this.isLocationFilterOpen = false;
    this.locationFilterPanel.hide();
    // Clear filter logic here
  }

  // Getters for filter states
  get hasTypeFilterValues(): boolean {
    return this.selectedTypes.length > 0;
  }

  get hasStatusFilterValues(): boolean {
    return this.selectedStatuses.length > 0;
  }

  get hasLocationFilterValues(): boolean {
    return this.selectedLocations.length > 0;
  }

  // Sort methods
  getSortIcon(field: string): string {
    if (this.currentSortField !== field || !this.currentSortOrder) {
      return 'assets/images/package/tabler_arrows-sort.svg';
    }
    
    if (this.currentSortOrder === 'asc') {
      return 'assets/images/customer/tabler_sort-ascending-letters.svg';
    } else {
      return 'assets/images/customer/sort-descending-letters.svg';
    }
  }

  customSort(event: any) {
    this.currentSortField = event.field || '';
    this.currentSortOrder = event.order === 1 ? 'asc' : event.order === -1 ? 'desc' : '';

    event.data.sort((data1: any, data2: any) => {
      const value1 = this.getFieldValue(data1, event.field);
      const value2 = this.getFieldValue(data2, event.field);

      let result = null;

      if (value1 == null && value2 != null) {
        result = -1;
      } else if (value1 != null && value2 == null) {
        result = 1;
      } else if (value1 == null && value2 == null) {
        result = 0;
      } else if (typeof value1 === 'string' && typeof value2 === 'string') {
        result = value1.localeCompare(value2);
      } else {
        result = (value1 < value2) ? -1 : (value1 > value2) ? 1 : 0;
      }

      return (event.order * result);
    });

    this.cdr.detectChanges();
  }

  private getFieldValue(obj: any, field: string): any {
    return field.split('.').reduce((o, f) => o && o[f], obj);
  }

  // Get campaign type display name
  getCampaignTypeDisplay(type: string): string {
    const typeMap: { [key: string]: string } = {
      'email': 'Email',
      'text-message': 'Text Message',
      'facebook': 'Facebook',
      'google': 'Google'
    };
    return typeMap[type] || type;
  }

  // Get status display name
  getStatusDisplay(status: string): string {
    const statusMap: { [key: string]: string } = {
      'active': 'Active',
      'scheduled': 'Scheduled',
      'stopped': 'Stopped',
      'completed': 'Completed',
      'draft': 'Draft',
      'archived': 'Archived',
      'paused': 'Paused'
    };
    return statusMap[status] || status;
  }

  // Get location display name
  getLocationDisplay(locationId: string): string {
    const location = this.locationOptions.find(loc => loc.value === locationId);
    return location ? location.label : locationId;
  }

  // Get location tooltip text
  getLocationTooltipText(campaign: Campaign): string {
    if (campaign.location_list && campaign.location_list.length > 0) {
      return campaign.location_list.map(location => `• ${location}`).join('\n');
    }
    return campaign.location;
  }

  // Get additional goals tooltip text
  getMoreGoalsTooltipText(campaign: Campaign): string {
    // Mock additional goals data - in real implementation, this would come from the campaign data
    const additionalGoals = [
      'Car Wash Booked: 800 / 1000',
      'Subscription Purchased: 120 / 200',
      'Offer Used: 450 / 500',
      'Clicked on Email: 450 / 100',
      'Clicked on Text Message: 450 / 500'
    ];
    
    return additionalGoals.map(goal => `• ${goal}`).join('\n');
  }

  // Mobile/tablet detection
  get isMobileOrTablet(): boolean {
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    const isSmallScreen = window.matchMedia('(max-width: 1024px)').matches;
    const isTouchWithSmallScreen = (
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) && 
      isSmallScreen
    );
    const hasMobileUA = mobileRegex.test(userAgent);
    return hasMobileUA || isTouchWithSmallScreen;
  }

  get isTouch(): boolean {
    return this.isMobileOrTablet;
  }

  // Pagination methods
  onPageChange(event: any): void {
    this.currentPage = event.page;
    this.rowsPerPage = event.rows;
    // TODO: Implement actual pagination logic when connecting to backend
    console.log('Page changed:', event);
  }

  onRowsPerPageChange(event: any): void {
    this.rowsPerPage = event.value;
    this.currentPage = 0; // Reset to first page when changing rows per page
    // TODO: Implement actual pagination logic when connecting to backend
    console.log('Rows per page changed:', event.value);
  }

  getEndItem(): number {
    return Math.min((this.currentPage + 1) * this.rowsPerPage, this.totalRecords);
  }
}
