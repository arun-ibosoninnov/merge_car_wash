import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { TooltipModule } from 'primeng/tooltip';
import { CustomerStatsCardComponent } from '../../../components/customer-stats-card/customer-stats-card.component';
import { CampaignBottomCardComponent } from '../../../components/campaign-bottom-card/campaign-bottom-card.component';
import { DashboardStatData } from '../../../shared/types';

@Component({
  selector: 'app-campaign-tab',
  standalone: true,
  imports: [CommonModule, ChartModule, TooltipModule, CustomerStatsCardComponent, CampaignBottomCardComponent],
  templateUrl: './campaign-tab.component.html',
  styleUrl: '../../dashboard.component.scss'
})
export class CampaignTabComponent {
  @Input() selectedCampaignPeriod!: string;
  @Input() isCampaignDropdownOpen = false;
  @Input() campaignDashboardStats: DashboardStatData[] = [];
  @Input() campaignBottomStats: DashboardStatData[] = [];
  @Input() periodOptions: Array<{ value: string; label: string }> = [];

  @Input() selectedCampaignType!: string;
  @Input() isCampaignTypeDropdownOpen = false;
  @Input() campaignTypeOptions: Array<{ value: string; label: string }> = [];

  @Input() selectedCampaignName!: string;
  @Input() isCampaignNameDropdownOpen = false;
  @Input() campaignNameOptions: Array<{ value: string; label: string }> = [];

  @Input() campaignPerformanceTrendData: any;
  @Input() campaignPerformanceTrendOptions: any;
  @Input() campaignFunnelData: any;
  @Input() campaignFunnelOptions: any;

  // Location dropdown (shared with other tabs)
  @Input() selectedLocation: string = '';
  @Input() selectedLocationLabel: string = '';
  @Input() isLocationDropdownOpen = false;
  @Input() locationOptions: Array<{ value: string; label: string }> = [];
  @Input() isInitialLoad: boolean = true; // Track if this is initial page load
  @Input() hasAppliedFilters: boolean = false; // Track if filters have been applied

  @Output() toggleCampaignDropdown = new EventEmitter<void>();
  @Output() selectCampaignPeriod = new EventEmitter<string>();
  @Output() toggleCampaignTypeDropdown = new EventEmitter<void>();
  @Output() selectCampaignType = new EventEmitter<string>();
  @Output() toggleCampaignNameDropdown = new EventEmitter<void>();
  @Output() selectCampaignName = new EventEmitter<string>();

  @Output() toggleLocationDropdown = new EventEmitter<void>();
  @Output() selectLocation = new EventEmitter<string>();

  // More reliable mobile/tablet detection
  get isMobileOrTablet(): boolean {
    // Check for user agent patterns
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    
    // Check screen size (common mobile/tablet breakpoints)
    const isSmallScreen = window.matchMedia('(max-width: 1024px)').matches;
    
    // Check for touch with screen size consideration
    const isTouchWithSmallScreen = (
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) && 
      isSmallScreen
    );
    
    // Check for specific mobile/tablet indicators
    const hasMobileUA = mobileRegex.test(userAgent);
    
    // Combine checks for better accuracy
    return hasMobileUA || isTouchWithSmallScreen;
  }

  // For backward compatibility, keeping the old property name
  get isTouch(): boolean {
    return this.isMobileOrTablet;
  }

  // Check if stats data is empty
  isCampaignStatsDataEmpty(): boolean {
    return !this.campaignDashboardStats || this.campaignDashboardStats.length === 0 || 
           this.campaignDashboardStats.every(stat => stat.value === '0' || parseInt(stat.value) === 0);
  }

  // Check if bottom stats data is empty
  isCampaignBottomStatsDataEmpty(): boolean {
    return !this.campaignBottomStats || this.campaignBottomStats.length === 0 ||
           this.campaignBottomStats.every(stat => stat.value === '0' || parseInt(stat.value) === 0);
  }

  // Check if campaign performance trend data is empty
  isCampaignPerformanceTrendDataEmpty(): boolean {
    const data = this.campaignPerformanceTrendData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Check if campaign funnel data is empty
  isCampaignFunnelDataEmpty(): boolean {
    const data = this.campaignFunnelData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Check if all data sources are empty
  isAllDataEmpty(): boolean {
    return this.isCampaignStatsDataEmpty() && 
           this.isCampaignBottomStatsDataEmpty() &&
           this.isCampaignPerformanceTrendDataEmpty() && 
           this.isCampaignFunnelDataEmpty();
  }

  // Helper method to determine if we should show the Figma empty state
  shouldShowEmptyState(): boolean {
    return !this.isInitialLoad && !this.hasAppliedFilters && this.isAllDataEmpty();
  }

  // Helper method to determine if we should show individual chart empty states
  shouldShowIndividualEmptyStates(): boolean {
    return this.hasAppliedFilters || !this.isInitialLoad;
  }
}


