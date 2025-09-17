import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChartModule } from 'primeng/chart';
import { TooltipModule } from 'primeng/tooltip';
import { CustomerStatsCardComponent } from '../../../components/customer-stats-card/customer-stats-card.component';
import { DashboardStatData } from '../../../shared/types';

@Component({
  selector: 'app-revenue-tab',
  standalone: true,
  imports: [CommonModule, ChartModule, TooltipModule, CustomerStatsCardComponent],
  templateUrl: './revenue-tab.component.html',
  styleUrl: '../../dashboard.component.scss'
})
export class RevenueTabComponent {
  @Input() selectedPeriod!: string;
  @Input() isDropdownOpen = false;
  @Input() periodOptions: Array<{ value: string; label: string }> = [];
  @Input() selectedLocation: string = '';
  @Input() selectedLocationLabel: string = '';
  @Input() isLocationDropdownOpen = false;
  @Input() locationOptions: Array<{ value: string; label: string }> = [];
  @Input() dashboardStats: DashboardStatData[] = [];
  @Input() topSellingService: { name: string; unitsSold: number; revenue: number } | null = null;
  @Input() revenueByServiceData: any;
  @Input() revenueByServiceOptions: any;
  @Input() revenueTrendData: any;
  @Input() revenueTrendOptions: any;
  @Input() avgRevenuePerTeamData: any;
  @Input() avgRevenuePerTeamOptions: any;
  @Input() isInitialLoad: boolean = true; // Track if this is initial page load
  @Input() hasAppliedFilters: boolean = false; // Track if filters have been applied
  @Input() revenueStatsData: any = { is_revenue_generated: false };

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
  

  // Dynamically derive legend items from the provided chart data
  get legendItems(): Array<{ label: string; color: string; value?: number }> {
    const labels: string[] = this.revenueByServiceData?.labels ?? [];
    const dataset = this.revenueByServiceData?.datasets?.[0] ?? {};
    const colors: string[] = dataset?.backgroundColor ?? [];
    const values: number[] = dataset?.data ?? [];

    return labels.map((label: string, index: number) => ({
      label,
      color: colors.length ? colors[index % colors.length] : '#cccccc',
      value: values[index]
    }));
  }

  // Split legend into two roughly equal groups to preserve the original layout
  get legendGroups(): Array<Array<{ label: string; color: string; value?: number }>> {
    const items = this.legendItems;
    const midpoint = Math.ceil(items.length / 2);
    return [items.slice(0, midpoint), items.slice(midpoint)];
  }

  // Helper method to check if revenue by service data has meaningful values
  hasRevenueByServiceData(): boolean {
    const data = this.revenueByServiceData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  // Helper method to check if revenue by service data is empty or all zeros
  isRevenueByServiceDataEmpty(): boolean {
    const data = this.revenueByServiceData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Helper method to check if revenue trend data has meaningful values
  hasRevenueTrendData(): boolean {
    const data = this.revenueTrendData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  // Helper method to check if revenue trend data is empty or all zeros
  isRevenueTrendDataEmpty(): boolean {
    const data = this.revenueTrendData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Helper method to check if average revenue per team data has meaningful values
  hasAvgRevenuePerTeamData(): boolean {
    const data = this.avgRevenuePerTeamData?.datasets?.[0]?.data;
    return data && data.length > 0 && !data.every((value: number) => value === 0);
  }

  // Helper method to check if average revenue per team data is empty or all zeros
  isAvgRevenuePerTeamDataEmpty(): boolean {
    const data = this.avgRevenuePerTeamData?.datasets?.[0]?.data;
    return !data || data.length === 0 || data.every((value: number) => value === 0);
  }

  // Helper method to check if ALL chart data is empty (for initial load empty state)
  isAllDataEmpty(): boolean {
    return this.isRevenueByServiceDataEmpty() && 
           this.isRevenueTrendDataEmpty() && 
           this.isAvgRevenuePerTeamDataEmpty() &&
           (!this.topSellingService || this.topSellingService.revenue === 0);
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


