import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { TooltipModule } from 'primeng/tooltip';
import { CustomerStatsCardComponent } from '../../../components/customer-stats-card/customer-stats-card.component';
import { ServiceOptinCardComponent } from '../../../components/service-optin-card/service-optin-card.component';
import { NewVsReturningCardComponent } from '../../../components/new-vs-returning-card/new-vs-returning-card.component';
import { DashboardStatData, ServiceOptinStatData, NewVsReturningData } from '../../../shared/types';

@Component({
  selector: 'app-customer-tab',
  standalone: true,
  imports: [CommonModule, ChartModule, TooltipModule, CustomerStatsCardComponent, ServiceOptinCardComponent, NewVsReturningCardComponent],
  templateUrl: './customer-tab.component.html',
  styleUrl: '../../dashboard.component.scss'
})
export class CustomerTabComponent {
  @Input() customerDashboardStats: DashboardStatData[] = [];
  @Input() newVsReturningData!: NewVsReturningData;
  @Input() serviceOptinStats: ServiceOptinStatData[] = [];

  @Input() newVsReturningTrendData: any;
  @Input() newVsReturningTrendOptions: any;
  @Input() visitFrequencyData: any;
  @Input() visitFrequencyOptions: any;
  @Input() monthlyAcquisitionData: any;
  @Input() monthlyAcquisitionOptions: any;
  @Input() customerStatsData: any;

  // Added to mirror RevenueTab dropdown controls
  @Input() selectedPeriod!: string;
  @Input() isDropdownOpen = false;
  @Input() periodOptions: Array<{ value: string; label: string }> = [];
  @Input() selectedLocation: string = '';
  @Input() selectedLocationLabel: string = '';
  @Input() isLocationDropdownOpen = false;
  @Input() locationOptions: Array<{ value: string; label: string }> = [];
  @Input() isInitialLoad: boolean = true; // Track if this is initial page load
  @Input() hasAppliedFilters: boolean = false; // Track if filters have been applied

  @Output() toggleDropdown = new EventEmitter<void>();
  @Output() selectPeriod = new EventEmitter<string>();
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

  // Helper methods for New vs Returning Trend chart
  hasNewVsReturningTrendData(): boolean {
    const data = this.newVsReturningTrendData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  isNewVsReturningTrendDataEmpty(): boolean {
    const data = this.newVsReturningTrendData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Helper methods for Visit Frequency chart
  hasVisitFrequencyData(): boolean {
    const data = this.visitFrequencyData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  isVisitFrequencyDataEmpty(): boolean {
    const data = this.visitFrequencyData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Helper methods for Monthly Acquisition chart
  hasMonthlyAcquisitionData(): boolean {
    const data = this.monthlyAcquisitionData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  isMonthlyAcquisitionDataEmpty(): boolean {
    const data = this.monthlyAcquisitionData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Check if stats data is empty
  isCustomerStatsDataEmpty(): boolean {
    return !this.customerDashboardStats || this.customerDashboardStats.length === 0 || 
           this.customerDashboardStats.every(stat => stat.value === '0' || parseInt(stat.value) === 0);
  }

  // Check if new vs returning data is empty
  isNewVsReturningDataEmpty(): boolean {
    return !this.newVsReturningData || 
           (parseInt(this.newVsReturningData.newCustomers.count) === 0 && 
            parseInt(this.newVsReturningData.returningCustomers.count) === 0);
  }

  // Check if service opt-in stats data is empty
  isServiceOptinStatsDataEmpty(): boolean {
    return !this.serviceOptinStats || this.serviceOptinStats.length === 0 ||
           this.serviceOptinStats.every(stat => stat.value === '0' || parseInt(stat.value) === 0);
  }

  // Check if all data sources are empty
  isAllDataEmpty(): boolean {
    return this.isNewVsReturningTrendDataEmpty() && 
           this.isVisitFrequencyDataEmpty() && 
           this.isMonthlyAcquisitionDataEmpty();
  }

  // Helper method to determine if we should show the Figma empty state
  shouldShowEmptyState(): boolean {
    
    return this.customerStatsData?.is_customer_found;
  }

  // Helper method to determine if we should show individual chart empty states
  shouldShowIndividualEmptyStates(): boolean {
    return this.hasAppliedFilters || !this.isInitialLoad;
  }
}


